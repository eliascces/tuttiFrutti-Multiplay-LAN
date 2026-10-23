import assert from "node:assert/strict";
import test from "node:test";
import { once, EventEmitter } from "node:events";
import { createLobby } from "../server/lobby.js";
import { matchActions } from "../server/match.js";

function matchFixture(seconds) {
  const lobby = createLobby();
  const events = new EventEmitter();
  const match = matchActions({ publish: room => events.emit("changed", room) });
  const { room, player } = lobby.create("Ana", {});
  const other = lobby.join(room.code, "Paz", {}).player;
  room.settings.seconds = seconds;
  player.ready = other.ready = true;
  lobby.start(room, player);
  match.open(room);
  return { room, player, other, lobby, match, events };
}

test("Stop cierra una sola vez y mantiene la entrega final", () => {
  const { room, player, match, events } = matchFixture(30);
  let changes = 0;
  events.on("changed", () => { changes += 1; });
  const name = room.round.letter + "na";
  const action = { roundId: room.round.id, answers: { name } };
  match.stop(room, player, action);
  match.stop(room, player, action);
  assert.equal(changes, 1);
  assert.equal(room.round.rows[0].word, name);
});

test("vencer el reloj publica una sola revisión automática", async () => {
  const { room, player, match, events } = matchFixture(.05);
  const hold = setTimeout(() => {}, 1000);
  try {
    match.draft(room, player, { roundId: room.round.id, answers: { name: room.round.letter + "na" } });
    await once(events, "changed");
    assert.equal(room.stage, "review");
    assert.equal(room.round.stoppedBy, null);
    assert.equal(room.round.rows[0].points, 10);
  } finally { clearTimeout(hold); }
});


test("el anfitrión pasa a quien sigue en línea y una sala vacía vence", () => {
  let at = 100;
  const lobby = createLobby({ now: () => at });
  const first = {};
  const second = {};
  const { room, player } = lobby.create("Alba", first);
  const other = lobby.join(room.code, "Noé", second).player;
  lobby.disconnect(room, player, first);
  assert.equal(room.host, other.id);
  lobby.disconnect(room, other, second);
  at += 601000;
  lobby.sweep();
  assert.throws(() => lobby.join(room.code, "Pía", {}), /caducó/);
});


test("el anfitrión resuelve una impugnación y se recalculan los duplicados", () => {
  const { room, player, other, match } = matchFixture(30);
  const roundId = room.round.id;
  const name = room.round.letter + "na";
  match.draft(room, other, { roundId, answers: { name } });
  match.stop(room, player, { roundId, answers: { name } });
  const rowId = other.id + "/name";
  match.challenge(room, player, { roundId, rowId, reason: "Revisar la categoría" });
  assert.throws(() => match.advance(room, player, { roundId }), /pendientes/);
  match.resolve(room, player, { roundId, rowId, accept: false });
  assert.deepEqual(room.round.rows.filter(row => row.category === "name").map(row => row.points), [10,0]);
  match.advance(room, player, { roundId });
  assert.equal(player.total, 10);
  assert.equal(other.total, 0);
  clearTimeout(room.round.timer);
});
