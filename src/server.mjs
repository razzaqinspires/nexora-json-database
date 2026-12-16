import "dotenv/config";
import http from "node:http";
import { readFile } from "node:fs/promises";
import { handleApi } from "./handler.mjs";

const PORT = Number(process.env.PORT || 8787);
const landingPage = new URL("../public/index.html", import.meta.url);

const server = http.createServer(async (req, res) => {
  const pathname = new URL(req.url || "/", "http://localhost").pathname;

  if ((req.method === "GET" || req.method === "HEAD") && (pathname === "/" || pathname === "/index.html")) {
    try {
      const html = await readFile(landingPage, "utf8");
      res.statusCode = 200;
      res.setHeader("content-type", "text/html; charset=utf-8");
      res.setHeader("cache-control", "public, max-age=300, stale-while-revalidate=3600");
      res.setHeader("x-content-type-options", "nosniff");
      res.setHeader("referrer-policy", "no-referrer");
      res.end(req.method === "HEAD" ? undefined : html);
    } catch (error) {
      console.error("[NEXORA] Landing page unavailable:", error);
      res.statusCode = 503;
      res.setHeader("content-type", "text/plain; charset=utf-8");
      res.setHeader("cache-control", "no-store");
      res.end("Nexora JSON Database service page is temporarily unavailable.");
    }
    return;
  }

  return handleApi(req, res);
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`Nexora JSON Database listening on :${PORT}`);
});
