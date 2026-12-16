import "dotenv/config";
import http from "node:http";
import { timingSafeEqual } from "node:crypto";
import { listDatasets, readDataset, writeDataset } from "./engine.mjs";

const PORT = Number(process.env.PORT || 8787);
const WRITE_KEY = process.env.NEXORA_WRITE_KEY || "";
const MAX_BODY = 256 * 1024;
const WINDOW_MS = 60_000;
const MAX_WRITES_PER_WINDOW = 12;
const writes = new Map();

function send(res, status, payload) {
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    "x-content-type-options": "nosniff",
    "referrer-policy": "no-referrer"
  });
  res.end(JSON.stringify(payload));
}

function isAuthorized(req) {
  const supplied = req.headers.authorization?.replace(/^Bearer\s+/i, "") || "";
  if (!WRITE_KEY || !supplied) return false;
  const a = Buffer.from(supplied);
  const b = Buffer.from(WRITE_KEY);
  return a.length === b.length && timingSafeEqual(a, b);
}

function rateLimited(req) {
  const key = req.socket.remoteAddress || "unknown";
  const now = Date.now();
  const recent = (writes.get(key) || []).filter((time) => now - time < WINDOW_MS);
  if (recent.length >= MAX_WRITES_PER_WINDOW) {
    writes.set(key, recent);
    return true;
  }
  recent.push(now);
  writes.set(key, recent);
  return false;
}

async function readBody(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY) {
      const error = new Error("Request body exceeds 256 KB.");
      error.statusCode = 413;
      throw error;
    }
    chunks.push(chunk);
  }
  try { return JSON.parse(Buffer.concat(chunks).toString("utf8")); }
  catch {
    const error = new Error("Request body must be valid JSON.");
    error.statusCode = 400;
    throw error;
  }
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
    if (req.method === "GET" && url.pathname === "/health") {
      return send(res, 200, { ok: true, service: "nexora-json-database", mode: "public-json-git-storage" });
    }
    if (req.method === "GET" && url.pathname === "/v1/datasets") {
      return send(res, 200, { items: listDatasets() });
    }
    const match = url.pathname.match(/^\/v1\/datasets\/([a-z0-9-]+)$/);
    if (match && req.method === "GET") {
      return send(res, 200, await readDataset(match[1]));
    }
    if (match && req.method === "PUT") {
      if (!isAuthorized(req)) return send(res, 401, { error: "Unauthorized" });
      if (rateLimited(req)) return send(res, 429, { error: "Write rate limit exceeded." });
      const body = await readBody(req);
      if (!body || typeof body !== "object" || Array.isArray(body) || !("data" in body)) {
        return send(res, 400, { error: "Expected { data, expectedSha }." });
      }
      const result = await writeDataset(match[1], body.data, body.expectedSha);
      return send(res, 200, { ok: true, ...result });
    }
    return send(res, 404, { error: "Route not found." });
  } catch (error) {
    const status = Number.isInteger(error.statusCode) ? error.statusCode : 500;
    return send(res, status, { error: status >= 500 ? "Request failed." : error.message, ...(error.details ? { details: error.details } : {}) });
  }
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`Nexora JSON Database API listening on :${PORT}`);
});
