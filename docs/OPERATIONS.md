# Operations Runbook

## Hosting platform

Vercel is the selected hosting platform for this repository. Railway is not used for Nexora JSON Database. Do not confuse this project with the unrelated `rise-crystals` Railway service or the separate Vercel project `nexora-cloud` (which is linked to a different GitHub repository).

**Deployment status:** the exact GitHub repository `razzaqinspires/nexora-json-database` was not connected to a Vercel project at the time of verification. No live API URL is confirmed. The existing `src/server.mjs` is a Node HTTP server for local execution; Vercel production deployment requires compatible serverless function entry points and route mapping before claiming API availability.

## Local run

```bash
npm install
npm run validate
npm test
cp .env.example .env
# Fill secrets locally, then:
npm start
```

## Vercel environment variables

Configure secrets in the Vercel project settings for the API deployment only:
- `GITHUB_TOKEN`: fine-grained GitHub token restricted to this repository with Contents read/write permission.
- `NEXORA_WRITE_KEY`: high-entropy API key used by trusted callers.
- `GITHUB_REPOSITORY_OWNER=razzaqinspires`
- `GITHUB_REPOSITORY_NAME=nexora-json-database`
- `GITHUB_BRANCH=main`

Never prefix secrets with `NEXT_PUBLIC_`, `VITE_`, or any client-exposed variable prefix. Never commit a real `.env` file.

## Deployment checklist

1. Connect `razzaqinspires/nexora-json-database` to its own Vercel project; do not reuse the separate `nexora-cloud` project.
2. Add and test Vercel-compatible API function routes.
3. Set the server-only environment variables above for Production and Preview as appropriate.
4. Deploy from the intended production branch.
5. Verify the health endpoint and dataset reads over HTTPS.
6. Test a controlled write using a current blob SHA and the write key; verify the resulting Git commit.
7. Confirm the dashboard points to the verified API base URL.

## GitHub credential

Create a fine-grained token restricted to this repository. Grant only Contents read/write. Store it as a Vercel server-side environment secret. Never place it in client-side variables or commit it to Git.

## Recovery

Use GitHub commit history to identify a known-good dataset revision. Restore the JSON file contents in a new commit, then run the validation workflow. Keep an independent archive if operational recovery objectives require protection beyond Git history.
