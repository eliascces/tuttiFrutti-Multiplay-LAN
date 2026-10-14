import { cleanText, letterDeck, scoreRows, validateWord } from "../js/rules.js";
import { randomUUID } from "node:crypto";
import { requireRoom } from "./lobby.js";

export function matchActions({ now = Date.now, publish }) {
  function open(room) {
    requireRoom(room.stage === "playing", "La sala todavía no está lista.");
    room.touched = now();
    room.draw ??= letterDeck();
    room.round = { id: randomUUID(), number: (room.round?.number ?? 0) + 1, letter: room.draw(), categories: [...room.settings.categories], deadline: now() + room.settings.seconds * 1000, drafts: new Map() };
    for (const player of room.players.values()) {
      if (player.connection) room.round.drafts.set(player.id, {});
    }
    const round = room.round;
    round.timer = setTimeout(() => {
      if (room.round === round && room.stage === "playing") closeRound(room, null);
    }, Math.max(0, round.deadline - now()));
    round.timer.unref();
  }
  function draft(room, player, request) {
    requireRoom(room?.round && room.round.id === request.roundId, "Esa ronda ya no está disponible.");
    if (room.stage === "playing" && now() >= room.round.deadline) closeRound(room, null);
    requireRoom(room.stage === "playing", "La ronda ya cerró.");
    const round = room.round;
    requireRoom(round.drafts.has(player.id), "Espera a la próxima ronda.");
    const answers = request.answers && typeof request.answers === "object" ? request.answers : {};
    const values = Object.fromEntries(round.categories.map(category => [category, cleanText(answers[category]).slice(0, 80)]));
    round.drafts.set(player.id, values);
    return values;
  }
  function stop(room, player, request) {
    if (room?.stage === "review" && room.round.id === request.roundId) return;
    const answers = draft(room, player, request);
    // The closing action persists this snapshot before publishing the review.
    requireRoom(Object.values(answers).some(answer => validateWord(answer, room.round.letter).valid), "Escribe al menos una respuesta que coincida con la letra antes de pulsar Stop.");
    closeRound(room, player.id);
  }

  function closeRound(room, stoppedBy) {
    if (room.stage !== "playing") return;
    clearTimeout(room.round.timer);
    room.round.stoppedBy = stoppedBy;
    room.stage = "review";
    room.round.rows = scoreRows([...room.round.drafts].flatMap(([playerId, words]) => room.round.categories.map(category => ({
      id: playerId + "/" + category, playerId, category, word: words[category] ?? "",
    }))), room.round.letter);
    publish(room);
  }
  function reviewRow(room, request) {
    requireRoom(room?.stage === "review" && room.round.id === request.roundId, "La revisión ya cerró.");
    const row = room.round.rows.find(item => item.id === request.rowId);
    requireRoom(row, "La respuesta ya no está disponible.");
    return row;
  }

  function challenge(room, player, request) {
    const row = reviewRow(room, request);
    requireRoom(room.round.drafts.has(player.id), "Solo los participantes de esta ronda pueden impugnar.");
    const reason = cleanText(request.reason).slice(0, 120);
    requireRoom(row.playerId !== player.id && row.points > 0 && !row.challenge && reason, "Solo puedes impugnar otra respuesta válida y necesitas un motivo.");
    row.challenge = { reason, by: player.id, status: "pending" };
    publish(room);
  }
  function resolve(room, player, request) {
    const row = reviewRow(room, request);
    requireRoom(room.host === player.id && row.challenge?.status === "pending", "Solo el anfitrión puede resolver el reclamo pendiente.");
    row.rejected = request.accept === false;
    row.challenge.status = row.rejected ? "rejected" : "accepted";
    room.round.rows = scoreRows(room.round.rows, room.round.letter);
    publish(room);
  }
  function advance(room, player, request) {
    requireRoom(room?.stage === "review" && room.host === player.id && room.round.id === request.roundId, "Solo el anfitrión puede confirmar la ronda pendiente.");
    requireRoom(room.round.rows.every(row => row.challenge?.status !== "pending"), "Resuelve las impugnaciones pendientes antes de avanzar.");
    const points = {};
    for (const row of room.round.rows) {
      room.players.get(row.playerId).total += row.points;
      points[row.playerId] = (points[row.playerId] ?? 0) + row.points;
    }
    room.history ??= [];
    room.history.push({ number: room.round.number, letter: room.round.letter, points });
    if (room.round.number >= room.settings.rounds) {
      room.stage = "finished";
    } else {
      room.stage = "playing";
      open(room);
    }
    publish(room);
  }
  function rematch(room, player) {
    requireRoom(room?.stage === "finished" && room.host === player.id, "Solo el anfitrión puede abrir la revancha.");
    room.stage = "lobby";
    room.rematch = true;
    room.draw = null;
    room.history = [];
    room.round = null;
    for (const participant of room.players.values()) {
      participant.ready = false;
      participant.total = 0;
    }
    publish(room);
  }
  return { open, draft, stop, challenge, resolve, advance, rematch };
}
