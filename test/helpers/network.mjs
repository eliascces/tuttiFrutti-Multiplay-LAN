import { once } from "node:events";
import { WebSocket } from "ws";
import { createApp } from "../../server.js";

export async function fixture(test) {
  const { server, sockets } = createApp();
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const url = "ws://127.0.0.1:" + server.address().port + "/socket";
  test.after(async () => {
    for (const socket of sockets.clients) socket.terminate();
    await new Promise(resolve => sockets.close(resolve));
    await new Promise(resolve => server.close(resolve));
  });
  return async () => {
    const peer = new WebSocket(url);
    const packets = [];
    peer.on("message", raw => packets.push(JSON.parse(raw)));
    await once(peer, "open");
    const wait = async (type, matches = () => true) => {
      const end = Date.now() + 2800;
      do {
        const index = packets.findIndex(packet => packet.type === type && matches(packet));
        if (index >= 0) return packets.splice(index, 1)[0];
        await new Promise(resolve => setTimeout(resolve, 8));
      } while (Date.now() < end);
      throw new Error("No llegó " + type + " · " + JSON.stringify(packets));
    };
    return { peer, wait, send: (type, data = {}) => peer.send(JSON.stringify({ ...data, type })) };
  };
}
