import http from "node:http";
import { fileURLToPath } from "node:url";
import { readFile } from "node:fs/promises";
import { resolve, extname, sep } from "node:path";
import { hostedPractice } from "./practice.mjs";
import { withToolArt } from "./town-assets.mjs";
const args = process.argv.slice(2);
const option = (key, fallback) =>
  args.includes(key) ? args[args.indexOf(key) + 1] : fallback;
const built = args.includes("--dist");
const root = resolve(fileURLToPath(new URL("..", import.meta.url)), built ? "dist" : ".");
const practice = resolve(root, "Willow-Creek-Moonrise.html");
const types = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".png": "image/png",
  ".svg": "image/svg+xml",
};
http
  .createServer(async (req, res) => {
    try {
      const url = new URL(req.url, "http://localhost");
      if (url.pathname === "/" && url.searchParams.get("scene") === "party") {
        res.writeHead(307, { Location: "/Willow-Creek-Moonrise.html" + url.search }).end();
        return;
      }
      const path = resolve(root, "." + decodeURIComponent(url.pathname));
      if (path !== root && !path.startsWith(root + sep)) {
        res.writeHead(403).end();
        return;
      }
      const town = path === root || (!built && url.pathname === "/town.html");
      const file = town ? resolve(root, "index.html") : path;
      let content = await readFile(file);
      if (!built && file === practice) content = hostedPractice(content.toString());
      if (!built && file === resolve(root, "modern.css"))
        content = withToolArt(content.toString(), await readFile(practice, "utf8"));
      res
        .writeHead(200, {
          "Content-Type": types[extname(file)] || "application/octet-stream",
          "Cache-Control": "no-store",
        })
        .end(content);
    } catch {
      res.writeHead(404).end("Not found");
    }
  })
  .listen(Number(option("--port", 8000)), option("--host", "127.0.0.1"), () =>
    console.log("Town preview ready"),
  );
