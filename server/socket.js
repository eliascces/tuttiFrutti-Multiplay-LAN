import { WebSocketServer, WebSocket } from "ws";
import { matchActions } from "./match.js";
import { createLobby, RoomError } from "./lobby.js";

export function send(socket, message) {
  if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify(message));
}

export function connectGame(server) {
  const sockets = new WebSocketServer({ server, path: "/socket", maxPayload: 8192 });
  const lobby = createLobby();
  const match = matchActions({ publish });
  function publish(room) {
    for (const player of room.players.values()) send(player.connection, lobby.state(room, player));
  }

  function dispatch(socket, request) {
    if (socket.player && socket.player.connection !== socket) throw new RoomError("Esta sesión se abrió en otra pestaña.");
    if (request.type === "rematch") {
      match.rematch(socket.room, socket.player);
      return;
    }
    if (request.type === "advance") {
      match.advance(socket.room, socket.player, request);
      return;
    }
    if (request.type === "resolve") {
      match.resolve(socket.room, socket.player, request);
      return;
    }
    if (request.type === "challenge") {
      match.challenge(socket.room, socket.player, request);
      return;
    }
    if (request.type === "stop") {
      match.stop(socket.room, socket.player, request);
      return;
    }
    if (request.type === "draft") {
      const answers = match.draft(socket.room, socket.player, request);
      send(socket, { type: "saved", requestId: request.requestId, roundId: request.roundId, answers });
      return;
    }
    if (request.type === "start") {
      lobby.start(socket.room, socket.player);
      match.open(socket.room);
      publish(socket.room);
      return;
    }
    if (request.type === "configure") {
      lobby.configure(socket.room, socket.player, request);
      publish(socket.room);
      return;
    }
    if (request.type === "ready") {
      if (socket.room?.stage !== "lobby") throw new RoomError("La preparación se confirma en la sala de espera.");
      socket.player.ready = request.ready === true;
      publish(socket.room);
      return;
    }
    if (!["create", "join", "resume"].includes(request.type)) throw new RoomError("Acción todavía no disponible.");
    if (socket.player) throw new RoomError("Ya estás en una sala.");
    const { room, player } = request.type === "create" ? lobby.create(request.name, socket) : request.type === "join" ? lobby.join(request.code, request.name, socket) : lobby.resume(request.code, request.token, socket);
    socket.player = player;
    socket.room = room;
    send(socket, { type: "session", code: room.code, id: player.id, token: player.token, name: player.name });
    publish(room);
  }
  sockets.on("connection", socket => {
    socket.alive = true;
    socket.on("pong", () => { socket.alive = true; });
    socket.on("error", () => socket.terminate());
    socket.on("close", () => {
      if (socket.room && lobby.disconnect(socket.room, socket.player, socket)) publish(socket.room);
    });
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
  const sweep = setInterval(() => lobby.sweep().forEach(publish), 15000);
  sweep.unref();
  const heartbeat = setInterval(() => {
    for (const client of sockets.clients) {
      if (!client.alive) client.terminate();
      else { client.alive = false; client.ping(); }
    }
  }, 15000);
  heartbeat.unref();
  sockets.on("close", () => { clearInterval(sweep); clearInterval(heartbeat); });
  return sockets;
}
