export function socketUrl(location = window.location) {
  return new URL("/socket", (location.protocol === "https:" ? "wss://" : "ws://") + location.host);
}

export function openSocket() {
  return new WebSocket(socketUrl());
}
