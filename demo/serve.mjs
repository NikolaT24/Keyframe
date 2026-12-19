import { createServer } from "node:http";
import { extname } from "node:path";
import { assets } from "./build.mjs";

const types = {
  ".html": "text/html",
  ".css": "text/css",
  ".js": "text/javascript",
};

// Serve only generated assets from memory, never arbitrary filesystem paths.
export function preview(files) {
  return (req, res) => {
    if (req.method !== "GET" && req.method !== "HEAD") {
      res.writeHead(405, { Allow: "GET, HEAD" }).end();
      return;
    }
    const [path] = req.url.split("?");
    if (path === "/de") {
      res.writeHead(308, { Location: req.url.replace(/^\/de/, "/de/") }).end();
      return;
    }
    const name = (path.endsWith("/") ? path + "index.html" : path).slice(1);
    if (!files.has(name)) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, {
      "Content-Type": types[extname(name)] + "; charset=utf-8",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "no-store",
    });
    res.end(req.method === "HEAD" ? undefined : files.get(name));
  };
}

if (import.meta.main) {
  createServer(preview(await assets())).listen(4173, "127.0.0.1", () => {
    console.log("Keyframe running at http://127.0.0.1:4173/ — Ctrl+C to stop");
  });
}
