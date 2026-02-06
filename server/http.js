import { readFile } from "node:fs/promises";

const types = { html: "text/html", js: "text/javascript", css: "text/css", webp: "image/webp", woff2: "font/woff2", svg: "image/svg+xml" };

export async function serve(req, res) {
  const raw = new URL(req.url, "http://localhost").pathname;
  const path = raw === "/" ? "/index.html" : raw;
  const ext = path.split(".").at(-1);
  if (!["GET", "HEAD"].includes(req.method)) {
    res.writeHead(405, { Allow: "GET, HEAD" }).end();
    return;
  }
  if (path !== "/index.html" && !/^\/(?:js|css|assets)\/[a-z0-9-]+\.(?:js|css|woff2|webp|svg)$/i.test(path)) {
    res.writeHead(404).end("Archivo no encontrado");
    return;
  }
  try {
    const contents = await readFile(new URL(".." + path, import.meta.url));
    res.writeHead(200, { "Content-Type": types[ext] + (ext === "woff2" || ext === "webp" ? "" : "; charset=utf-8"), "X-Content-Type-Options": "nosniff" });
    res.end(req.method === "HEAD" ? undefined : contents);
  } catch {
    res.writeHead(404).end("Archivo no encontrado");
  }
}
