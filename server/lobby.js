import { randomUUID } from "node:crypto";

export class RoomError extends Error {}

export function requireRoom(condition, message) {
  if (!condition) throw new RoomError(message);
}


export function createLobby({ now = Date.now } = {}) {
  const rooms = new Map();

  function addPlayer(room, name, connection) {
    const player = { id: randomUUID(), name: String(name ?? ""), connection, ready: false, total: 0 };
    room.players.set(player.id, player);
    return player;
  }

  function create(name, connection) {
    const room = { code: randomUUID().slice(0, 6).toUpperCase(), stage: "lobby", players: new Map(), touched: now() };
    const player = addPlayer(room, name, connection);
    room.host = player.id;
    rooms.set(room.code, room);
    return { room, player };
  }

  return { create };
}
