export function socketUrl(location = window.location) {
  return new URL("/socket", (location.protocol === "https:" ? "wss://" : "ws://") + location.host);
}

export function openSocket() {
  return new WebSocket(socketUrl());
}


export function serverClock() {
  let offset = 0;
  return {
    sync(serverNow, clientNow = Date.now()) { offset = serverNow - clientNow; },
    now() { return Date.now() + offset; },
  };
}
