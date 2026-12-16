import { readFile } from "node:fs/promises";

export default async function handler(_req, res) {
  try {
    const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
    res.statusCode = 200;
    res.setHeader("content-type", "text/html; charset=utf-8");
    res.setHeader("cache-control", "public, max-age=300, stale-while-revalidate=3600");
    res.setHeader("x-content-type-options", "nosniff");
    res.setHeader("referrer-policy", "no-referrer");
    res.end(html);
  } catch {
    res.statusCode = 500;
    res.setHeader("content-type", "text/plain; charset=utf-8");
    res.end("Nexora JSON Database service page is temporarily unavailable.");
  }
}
