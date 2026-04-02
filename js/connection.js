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


export function createConnection({ onPacket, onStatus }) {
  let socket;
  let pending;
  let session;
  let retry;
  let attempts = 0;
  const send = packet => {
    if (socket?.readyState !== WebSocket.OPEN) return false;
    socket.send(JSON.stringify(packet));
    return true;
  };
  function connect() {
    clearTimeout(retry);
    if (socket && socket.readyState < WebSocket.CLOSING) return;
    onStatus(session ? "reconnecting" : "connecting");
    const current = openSocket();
    socket = current;
    current.addEventListener("open", () => {
      if (socket !== current) return;
      if (session) send({ type: "resume", ...session, requestId: "resume" });
      else if (pending) send(pending);
    });
    current.addEventListener("message", event => {
      if (socket !== current) return;
      const packet = JSON.parse(event.data);
      if (packet.type === "session") {
        session = { code: packet.code, token: packet.token };
        pending = null;
        attempts = 0;
        onStatus("online");
      }
      if (packet.type === "error") {
        if (packet.requestId === "entry") pending = null;
        if (packet.requestId === "resume") session = null;
      }
      onPacket(packet);
    });
    current.addEventListener("close", event => {
      if (socket !== current) return;
      onStatus("offline");
      if (event.code === 4000) { session = null; return; }
      if (session && attempts < 6) retry = setTimeout(connect, Math.min(1000 * 2 ** attempts++, 12000));
    });
  }
  return {
    send,
    enter(packet) {
      pending = { ...packet, requestId: "entry" };
      if (!send(pending)) connect();
    },
    retry() { attempts = 0; connect(); },
    leave() {
      clearTimeout(retry);
      session = pending = null;
      socket?.close();
      socket = null;
      onStatus("idle");
    },
  };
}
