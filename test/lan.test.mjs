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
