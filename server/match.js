import { requireRoom } from "./lobby.js";

export function matchActions({ now = Date.now, publish }) {
  function open(room) {
    requireRoom(room.stage === "playing", "La sala todavía no está lista.");
    room.touched = now();
  }
  return { open };
}
