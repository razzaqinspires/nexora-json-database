# Nexora JSON Database API

The Node.js HTTP service is a small server-side adapter over GitHub's Contents API. Vercel is the selected hosting platform; Railway is not used. The current `src/server.mjs` entry point supports local Node execution. Production on Vercel requires Vercel-compatible serverless function entry points and route mapping; do not treat this standalone server as a deployed Vercel API.

## Environment

Copy `.env.example` into your private deployment environment and set:
- `GITHUB_TOKEN`: fine-grained GitHub token limited to this repository with Contents read/write permission.
- `NEXORA_WRITE_KEY`: high-entropy API key used by trusted callers.
- `GITHUB_REPOSITORY_OWNER`, `GITHUB_REPOSITORY_NAME`, `GITHUB_BRANCH`: optional repository target overrides.

Never commit a real `.env` file or expose either credential in browser/mobile applications.

## Routes

- `GET /health` — process health.
- `GET /v1/datasets` — allowlisted dataset IDs and paths.
- `GET /v1/datasets/:id` — retrieve the current public JSON and blob SHA.
- `PUT /v1/datasets/:id` — validate and commit a replacement dataset.

### Write request

Requires `Authorization: Bearer <NEXORA_WRITE_KEY>`.

```json
{
  "expectedSha": "current-content-blob-sha",
  "data": {
    "version": "1.0.0",
    "updated_at": "2026-12-16T00:00:00.000Z",
    "items": []
  }
}
```

The `expectedSha` is mandatory. It prevents a client with a stale copy from silently overwriting a newer revision. A successful write creates a Git commit; validation errors return 422.

## Operational controls

The initial service enforces a 256 KB request-body limit, an in-memory per-IP write limit, a fixed dataset allowlist, schema validation, and no-store response headers. Deploy behind HTTPS and an appropriate reverse proxy. The in-memory rate limiter is per-process and resets on restart; production deployments with multiple instances should add a shared rate-limit store and request audit logs.
