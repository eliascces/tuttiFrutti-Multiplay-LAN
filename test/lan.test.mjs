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
