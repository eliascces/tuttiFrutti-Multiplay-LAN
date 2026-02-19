export class RoomError extends Error {}

export function requireRoom(condition, message) {
  if (!condition) throw new RoomError(message);
}
