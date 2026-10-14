import assert from "node:assert/strict";
import { once } from "node:events";
import { createApp } from "../server.js";

const { server, sockets } = createApp();
server.listen(0, "127.0.0.1");
await once(server,"listening");
const origin = "http://127.0.0.1:" + server.address().port;
try {
  for (const path of ["/", "/js/main.js", "/js/views.js", "/css/style.css", "/css/type.css", "/assets/mesa.webp"]) {
    assert.equal((await fetch(origin + path, {method:"HEAD"})).status, 200, path);
  }
  const info = await fetch(origin + "/api/info").then(response => response.json());
  assert.deepEqual(info, {lan:false,addresses:[]});
  console.log("Arranque local y recursos verificados.");
} finally {
  await new Promise(resolve => sockets.close(resolve));
  await new Promise(resolve => server.close(resolve));
}
