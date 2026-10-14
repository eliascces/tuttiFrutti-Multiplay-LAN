import { randomInt, randomUUID } from "node:crypto";
import { CATEGORIES, DEFAULT_CATEGORIES, rankPlayers, cleanText, wordKey } from "../js/rules.js";

export class RoomError extends Error {}

export function requireRoom(condition, message) {
  if (!condition) throw new RoomError(message);
}


export function createLobby({ now = Date.now } = {}) {
  const rooms = new Map();
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ";

  function makeCode() {
    let code;
    do {
      code = Array.from({ length: 6 }, () => alphabet[randomInt(alphabet.length)]).join("");
    } while (rooms.has(code));
    return code;
  }

  function addPlayer(room, name, connection) {
    const label = cleanText(name);
    requireRoom(label.length > 0 && [...label].length <= 24, "Escribe un nombre de 1 a 24 caracteres.");
    requireRoom(![...room.players.values()].some(player => wordKey(player.name) === wordKey(label)), "Ese nombre ya se usa en la sala.");
    const player = { id: randomUUID(), token: randomUUID(), name: label, connection, ready: false, total: 0 };
    room.players.set(player.id, player);
    return player;
  }

  function create(name, connection) {
    const room = { code: makeCode(), stage: "lobby", settings: { categories: [...DEFAULT_CATEGORIES], seconds: 120, rounds: 3 }, players: new Map(), touched: now() };
    const player = addPlayer(room, name, connection);
    room.host = player.id;
    rooms.set(room.code, room);
    return { room, player };
  }

  function get(code) {
    const room = rooms.get(typeof code === "string" ? code.trim().toUpperCase() : "");
    requireRoom(room, "No encontramos esa sala. Comprueba el código o crea una sala nueva si ya caducó.");
    return room;
  }

  function join(code, name, connection) {
    const room = get(code);
    requireRoom(room.stage === "lobby", "Esa partida ya empezó. Pide el código para una nueva mesa.");
    requireRoom(room.players.size < 8, "La sala está llena. Admite hasta ocho jugadores.");
    return { room, player: addPlayer(room, name, connection) };
  }

  function state(room, player) {
    return { type: "state", code: room.code, stage: room.stage, host: room.host,
      self: player.id, now: now(), settings: room.settings, rematch: Boolean(room.rematch), canStart: room.stage === "lobby" && canStart(room),
      canPlay: room.round?.drafts.has(player.id) ?? false,
      own: room.round?.drafts.get(player.id) ?? {},
      history: room.history ?? [],
      standings: room.stage === "finished" ? rankPlayers([...room.players.values()].map(({ id, name, total }) => ({ id, name, total }))) : [],
      stoppedBy: room.stage === "review" ? room.round.stoppedBy : null,
      rows: room.stage === "review" || room.stage === "finished" ? room.round.rows : [],
      round: room.round ? { id: room.round.id, number: room.round.number, letter: room.round.letter, categories: room.round.categories, deadline: room.round.deadline } : null,
      players: [...room.players.values()].map(({ id, name, ready, connection, total }) => ({ id, name, ready, online: Boolean(connection), total })),
    };
  }

  function disconnect(room, player, connection) {
    if (player.connection !== connection) return false;
    player.connection = null;
    player.disconnectedAt = now();
    player.ready = false;
    room.touched = now();
    if (room.host === player.id) room.host = [...room.players.values()].find(person => person.connection)?.id ?? player.id;
    return true;
  }

  function configure(room, player, request) {
    requireRoom(room?.stage === "lobby" && room.host === player.id, "Solo el anfitrión puede ajustar la sala.");
    const allowed = new Set(CATEGORIES.map(category => category.id));
    const categories = Array.isArray(request.categories) ? [...new Set(request.categories)] : [];
    requireRoom(categories.length > 0 && categories.every(category => allowed.has(category)), "Elige al menos una categoría disponible.");
    const { seconds, rounds } = request;
    requireRoom(Number.isInteger(seconds) && seconds >= 30 && seconds <= 180, "Elige un reloj de 30 a 180 segundos.");
    requireRoom(Number.isInteger(rounds) && rounds >= 1 && rounds <= 8, "Elige entre una y ocho rondas.");
    room.settings = { categories, seconds, rounds };
  }

  function canStart(room) {
    const present = [...room.players.values()].filter(player => player.connection);
    return present.length >= 2 && present.every(player => player.ready);
  }

  function start(room, player) {
    requireRoom(room?.stage === "lobby" && room.host === player.id, "Solo el anfitrión puede iniciar.");
    requireRoom(canStart(room), "Se necesitan al menos dos personas y todas deben estar listas.");
    room.stage = "playing";
  }

  function resume(code, token, connection) {
    const room = get(code);
    const player = typeof token === "string" && [...room.players.values()].find(person => person.token === token);
    requireRoom(player && (player.disconnectedAt == null || now() - player.disconnectedAt <= 90000), "Tu sesión venció. Vuelve a unirte a la sala.");
    const replaced = player.connection;
    player.connection = connection;
    player.disconnectedAt = null;
    if (!room.players.get(room.host)?.connection) room.host = player.id;
    if (replaced && replaced !== connection) replaced.close(4000, "La sesión se abrió en otra pestaña");
    room.touched = now();
    return { room, player };
  }

  function sweep() {
    const changed = [];
    for (const [code, room] of rooms) {
      if (![...room.players.values()].some(player => player.connection) && now() - room.touched >= 600000) {
        clearTimeout(room.round?.timer);
        rooms.delete(code);
        continue;
      }
      if (room.stage !== "lobby") continue;
      let pruned = false;
      for (const [id, player] of room.players) {
        if (!player.connection && now() - player.disconnectedAt > 90000) {
          room.players.delete(id);
          pruned = true;
        }
      }
      if (pruned) changed.push(room);
    }
    return changed;
  }

  return { create, join, state, disconnect, configure, start, resume, sweep };
}
