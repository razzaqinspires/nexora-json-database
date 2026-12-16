# Nexora JSON Database API

The Node.js HTTP service is deployed on Vercel and uses GitHub's Contents API as versioned storage. It serves public datasets for read access and accepts authenticated writes from trusted server-side callers.

## Environment

Configure these values in the database Vercel project:
- GITHUB_TOKEN: fine-grained token restricted to this repository with Contents read/write.
- NEXORA_WRITE_KEY: high-entropy server-to-server write credential.
- GITHUB_REPOSITORY_OWNER=razzaqinspires
- GITHUB_REPOSITORY_NAME=nexora-json-database
- GITHUB_BRANCH=main in Production. Preview deployments may use a feature branch.

Never ship either credential to browser or mobile clients.

## Routes

- GET /api/health — readiness. Returns 200 only when GitHub write access and NEXORA_WRITE_KEY are configured.
- GET /api/v1/datasets — allowlisted dataset IDs, paths, and confidentiality labels.
- GET /api/v1/datasets/:id — retrieve the current JSON and blob SHA.
- PUT /api/v1/datasets/:id — validate and commit a replacement dataset.

### Write request

Requires Authorization: Bearer <NEXORA_WRITE_KEY>.

The body must include expectedSha (the current content blob SHA) and data. The SHA is mandatory to prevent a stale client from silently overwriting a newer revision. Successful writes create a Git commit; schema errors return 422 and concurrent revision conflicts return 409.

## Private vault

The nexora-private-vault dataset accepts only encrypted envelopes validated by schemas/private-vault.schema.json. The application must encrypt every record with AES-256-GCM before write. The encryption key does not belong in this repository or the database service. Never put plaintext identity, credentials, session tokens, OTP codes, or personal information in this dataset.

## Operational controls

The API enforces a bounded 900 KB request body, a per-IP write rate limit, a fixed dataset allowlist, schema validation, optimistic SHA updates, and no-store response headers. The Nexora Cloud adapter caps the serialized private vault document at 700 KB and retries SHA conflicts a bounded number of times. This is low-volume Git-backed storage, not a transactional database or object store.
