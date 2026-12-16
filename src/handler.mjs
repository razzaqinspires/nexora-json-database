import { timingSafeEqual } from "node:crypto";
import { listDatasets, readDataset, writeDataset } from "./engine.mjs";

const MAX_BODY = 900 * 1024;
const WINDOW_MS = 60_000;
const MAX_WRITES_PER_WINDOW = 60;
const writes = new Map();

function send(res, status, payload) {
  res.statusCode = status;
  res.setHeader("content-type", "application/json; charset=utf-8");
  res.setHeader("cache-control", "no-store");
  res.setHeader("x-content-type-options", "nosniff");
  res.setHeader("referrer-policy", "no-referrer");
  res.end(JSON.stringify(payload));
}
function authorized(req) {
  const expected = process.env.NEXORA_WRITE_KEY || "";
  const supplied = String(req.headers.authorization || "").replace(/^Bearer\\s+/i, "");
  if (!expected || !supplied) return false;
  const a = Buffer.from(supplied);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}
function limited(req) {
  const key = String(req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "unknown").split(",")[0].trim();
  const now = Date.now();
  const recent = (writes.get(key) || []).filter((time) => now - time < WINDOW_MS);
  if (recent.length >= MAX_WRITES_PER_WINDOW) { writes.set(key, recent); return true; }
  recent.push(now); writes.set(key, recent); return false;
}
async function body(req) {
  if (req.body && typeof req.body === "object") return req.body;
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY) { const error = new Error("Request body exceeds 900 KB."); error.statusCode = 413; throw error; }
    chunks.push(chunk);
  }
  try { return JSON.parse(Buffer.concat(chunks).toString("utf8")); }
  catch { const error = new Error("Request body must be valid JSON."); error.statusCode = 400; throw error; }
}

export async function handleApi(req, res, forcedPath) {
  try {
    const url = new URL(req.url || "/", "https://nexora.invalid");
    const pathname = forcedPath || url.pathname;
    if (req.method === "OPTIONS") {
      res.setHeader("allow", "GET, PUT, OPTIONS");
      return send(res, 204, {});
    }
    if (req.method === "GET" && (pathname === "/health" || pathname === "/api/health")) {
      const writeReady = Boolean(process.env.GITHUB_TOKEN && process.env.NEXORA_WRITE_KEY);
      return send(res, writeReady ? 200 : 503, {
        ok: writeReady,
        service: "nexora-json-database",
        mode: "public-json-git-storage",
        platform: "vercel",
        writeReady,
        ...(writeReady ? {} : { action: "Configure server-side GITHUB_TOKEN with repository Contents read/write and NEXORA_WRITE_KEY." })
      });
    }
    if (req.method === "GET" && (pathname === "/v1/datasets" || pathname === "/api/v1/datasets")) {
      return send(res, 200, { items: listDatasets() });
    }
    const routePath = pathname.startsWith("/api/") ? pathname.slice(4) : pathname;
    const match = routePath.match(/^\/v1\/datasets\/([a-z0-9-]+)$/);
    if (match && req.method === "GET") return send(res, 200, await readDataset(match[1]));
    if (match && req.method === "PUT") {
      if (!authorized(req)) return send(res, 401, { error: "Unauthorized" });
      if (limited(req)) return send(res, 429, { error: "Write rate limit exceeded." });
      const payload = await body(req);
      if (!payload || typeof payload !== "object" || Array.isArray(payload) || !("data" in payload)) {
        return send(res, 400, { error: "Expected { data, expectedSha }." });
      }
      return send(res, 200, { ok: true, ...await writeDataset(match[1], payload.data, payload.expectedSha) });
    }
    return send(res, 404, { error: "Route not found." });
  } catch (error) {
    const status = Number.isInteger(error.statusCode) ? error.statusCode : 500;
    return send(res, status, { error: status >= 500 ? "Request failed." : error.message, ...(error.details ? { details: error.details } : {}) });
  }
}
