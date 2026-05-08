import assert from "node:assert/strict";
import test from "node:test";
import { fixture } from "./helpers/network.mjs";

async function enter(connect, name, code) {
  const client = await connect();
  client.send(code ? "join" : "create", { name, code });
  client.session = await client.wait("session");
  await client.wait("state");
  return client;
}

test("dos navegadores ven la misma sala y preparación", async t => {
  const connect = await fixture(t);
  const host = await enter(connect, "Lucía");
  const other = await enter(connect, "José", host.session.code);
  host.send("ready", { ready: true });
  const state = await other.wait("state", packet => packet.players.find(player => player.name === "Lucía")?.ready);
  assert.equal(state.players.length, 2);
  assert.equal(state.host, host.session.id);
});


test("ocho personas completan una ronda y hay aviso para una novena", async t => {
  const connect = await fixture(t);
  const host = await enter(connect, "Anfitrión");
  const players = [host];
  for (let i = 2; i <= 8; i += 1) players.push(await enter(connect, "Persona " + i, host.session.code));
  const ninth = await connect();
  ninth.send("join", { code: host.session.code, name: "Novena" });
  assert.match((await ninth.wait("error")).message, /llena/);
  for (const client of players) client.send("ready", { ready: true });
  await host.wait("state", state => state.canStart);
  host.send("start");
  const opened = await host.wait("state", state => state.stage === "playing");
  host.send("stop", { roundId: opened.round.id, answers: { name: opened.round.letter + "na" } });
  const scores = await players.at(-1).wait("state", state => state.stage === "review");
  assert.equal(scores.rows.length, 48);
});


test("las salas mantienen listas y etapas separadas", async t => {
  const connect = await fixture(t);
  const first = await enter(connect, "Ana");
  const second = await enter(connect, "Ana");
  const visitor = await enter(connect, "Sol", first.session.code);
  assert.notEqual(first.session.code, second.session.code);
  first.send("ready", { ready: true });
  visitor.send("ready", { ready: true });
  await first.wait("state", state => state.canStart);
  first.send("start");
  const opened = await first.wait("state", state => state.stage === "playing");
  first.send("stop", { roundId: opened.round.id, answers: { name: opened.round.letter + "na" } });
  await first.wait("state", state => state.stage === "review");
  second.send("ready", { ready: true });
  const stillWaiting = await second.wait("state", state => state.players[0].ready);
  assert.equal(stillWaiting.stage, "lobby");
  assert.equal(stillWaiting.players.length, 1);
  assert.deepEqual(stillWaiting.rows, []);
});


test("un borrador permanece privado hasta abrir revisión", async t => {
  const connect = await fixture(t);
  const host = await enter(connect, "Cora");
  const other = await enter(connect, "Paz", host.session.code);
  for (const client of [host, other]) client.send("ready", { ready: true });
  await host.wait("state", state => state.canStart);
  host.send("start");
  const start = await other.wait("state", state => state.stage === "playing");
  const name = start.round.letter + "la";
  host.send("draft", { roundId: start.round.id, answers: { name }, requestId: 1 });
  assert.equal((await host.wait("saved")).answers.name, name);
  assert.deepEqual(start.own, {});
  assert.deepEqual(start.rows, []);
  host.send("stop", { roundId: start.round.id, answers: { name } });
  const revealed = await other.wait("state", state => state.stage === "review");
  assert.ok(revealed.rows.some(row => row.word === name));
});


test("reconectar devuelve el último borrador propio", async t => {
  const connect = await fixture(t);
  const host = await enter(connect, "Inés");
  const other = await enter(connect, "Luisa", host.session.code);
  for (const client of [host, other]) client.send("ready", { ready: true });
  await host.wait("state", state => state.canStart);
  host.send("start");
  const start = await other.wait("state", state => state.stage === "playing");
  const name = start.round.letter + "na";
  other.send("draft", { roundId: start.round.id, answers: { name } });
  await other.wait("saved");
  other.peer.close();
  const back = await connect();
  back.send("resume", { code: other.session.code, token: other.session.token });
  assert.equal((await back.wait("state")).own.name, name);
});
