import { letterDeck } from "../js/rules.js";
import { randomUUID } from "node:crypto";
import { requireRoom } from "./lobby.js";

export function matchActions({ now = Date.now, publish }) {
  function open(room) {
    requireRoom(room.stage === "playing", "La sala todavía no está lista.");
    room.touched = now();
    room.draw ??= letterDeck();
    room.round = { id: randomUUID(), number: (room.round?.number ?? 0) + 1, letter: room.draw(), categories: [...room.settings.categories], deadline: now() + room.settings.seconds * 1000 };
  }
  return { open };
}
