import { WebSocketServer, WebSocket } from "ws";

export function send(socket, message) {
  if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify(message));
}

export function connectGame(server) {
  const sockets = new WebSocketServer({ server, path: "/socket", maxPayload: 8192 });
  sockets.on("connection", socket => {
    socket.on("error", () => socket.terminate());
    send(socket, { type: "hello", now: Date.now() });
  });
  return sockets;
}
