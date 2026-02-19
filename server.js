import { createServer } from "node:http";
import { networkInterfaces } from "node:os";
import { pathToFileURL } from "node:url";
import { connectGame } from "./server/socket.js";
import { serve } from "./server/http.js";

export function createApp({ lan = false } = {}) {
  const addresses = lan ? Object.values(networkInterfaces()).flat().filter(item => item?.family === "IPv4" && !item.internal).map(item => item.address) : [];
  const server = createServer((req, res) => {
    if (req.url === "/api/info" && req.method === "GET") {
      res.writeHead(200, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
      res.end(JSON.stringify({ lan, addresses }));
      return;
    }
    void serve(req, res);
  });
  return { server, addresses, sockets: connectGame(server) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const lan = process.argv.includes("--lan");
  const port = Number(process.env.PORT ?? 3000);
  const { server, addresses } = createApp({ lan });
  server.listen(port, lan ? "0.0.0.0" : "127.0.0.1", () => {
    const actual = server.address().port;
    console.log("Tutifruti: http://127.0.0.1:" + actual);
    for (const address of addresses) console.log("En tu red: http://" + address + ":" + actual);
  });
}
