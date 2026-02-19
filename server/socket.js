import { WebSocketServer, WebSocket } from "ws";
import { RoomError } from "./lobby.js";

export function send(socket, message) {
  if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify(message));
}

export function connectGame(server) {
  const sockets = new WebSocketServer({ server, path: "/socket", maxPayload: 8192 });
  function dispatch() { throw new RoomError("Acción todavía no disponible."); }
  sockets.on("connection", socket => {
    socket.on("error", () => socket.terminate());
    send(socket, { type: "hello", now: Date.now() });
    socket.on("message", raw => {
      let request;
      try {
        request = JSON.parse(raw.toString());
        if (!request || typeof request.type !== "string") throw new RoomError("Solicitud no válida.");
        dispatch(socket, request);
      } catch (error) {
        send(socket, { type: "error", requestId: request?.requestId, message: error instanceof RoomError ? error.message : "No se pudo procesar la solicitud." });
      }
    });
  });
  return sockets;
}
