<div align="center">

# NEXORA CLOUD
### JSON DATABASE · GIT-BASED STORAGE

**A lightweight, transparent, version-controlled data layer for the Razzaq Ventures ecosystem.**

[![Public Repository](https://img.shields.io/badge/repository-public-16a34a)](https://github.com/razzaqinspires/nexora-json-database)
[![Storage](https://img.shields.io/badge/storage-JSON-2563eb)](#data-model)
[![Versioning](https://img.shields.io/badge/versioning-Git-f97316)](#versioning--recovery)
[![Automation](https://img.shields.io/badge/automation-GitHub_Actions-8b5cf6)](.github/workflows/database-check.yml)

</div>

---

> **Project status — foundation release.** This repository is a public, Git-backed store for public JSON records plus a narrowly scoped encrypted private-vault dataset. The private vault accepts ciphertext envelopes only; it is not a plaintext secret store or a transactional relational database.

## 01 · Overview

Nexora JSON Database is a structured collection of JSON documents stored in Git. It provides a simple source of truth for public project metadata, service catalogues, public portfolio entries, and other information that can safely be published.

The repository is designed to support the **ARIFI-RAZZAQ-LIBRARY** and **Nexora Cloud** ecosystem while keeping the operating model understandable: data is represented as files, schemas define their shape, validation checks changes, and Git records every accepted revision.

### Design principles

- **Public by design:** only publish information that is intended for unrestricted access.
- **Schema-first:** data contracts live in `schemas/` and are checked before changes are accepted.
- **Traceable:** Git commits provide authorship, history, review, and rollback.
- **Automation-ready:** GitHub Actions validates JSON on pushes and pull requests.
- **Portable:** no proprietary database engine or paid database service is required for this public-data layer.
- **Modular:** datasets are separated by domain so applications can consume only what they need.

## 02 · Architecture

![Nexora data lifecycle](assets/nexora-data-flow.svg)

The lifecycle is intentionally explicit:

```mermaid
flowchart LR
  A[Library / Web / Mobile / Bot] --> B[Trusted API or Maintainer]
  B --> C[Validate input]
  C -->|valid| D[JSON documents]
  C -->|invalid| X[Reject change]
  D --> E[Git commit]
  E --> F[GitHub repository]
  F --> G[Public read access]
  F --> H[Actions validation]
  F --> I[Git history / recovery]
```

**Important boundary:** clients should not write directly to the public repository using an embedded GitHub token. A trusted server-side API or maintainer workflow must authenticate the caller, validate the requested operation, enforce allowlisted paths, and then create a commit. Never ship a repository write token in browser or mobile code.

## 03 · Repository map

```text
nexora-json-database/
├── .github/workflows/database-check.yml
├── assets/
│   ├── nexora-data-flow.svg
│   ├── nexora-architecture.svg
│   └── nexora-readme-preview.svg
├── data/
│   ├── library/
│   ├── nexora/
│   └── razzaq-ventures/
├── docs/
│   ├── API.md
│   └── OPERATIONS.md
├── schemas/
│   ├── collection.schema.json
│   └── configurations.schema.json
├── scripts/validate-database.mjs
├── src/
│   ├── datasets.mjs
│   ├── engine.mjs
│   └── server.mjs
├── test/datasets.test.mjs
├── .env.example
├── .gitignore
├── package.json
├── CHANGELOG.md
├── CONTRIBUTING.md
└── README.md
```

| Path | Purpose |
|---|---|
| `data/library/` | Public Library catalogue and explicitly public content |
| `data/nexora/` | Public service directory and non-secret configuration |
| `data/razzaq-ventures/` | Public brand and portfolio metadata |
| `schemas/` | JSON Schema contracts |
| `scripts/` | Validation and controlled synchronization utilities |
| `.github/workflows/` | Automated quality checks |
| `assets/` | Architecture diagrams and documentation illustrations |

## 04 · Data model

Each dataset is a JSON document with a predictable top-level structure. Example:

```json
{
  "version": "1.0.0",
  "updated_at": "2026-12-16T00:00:00.000Z",
  "items": [
    {
      "id": "whiskay-rpg",
      "name": "Whiskay RPG",
      "category": "game",
      "status": "development",
      "description": "Public project catalogue entry."
    }
  ]
}
```

Use stable, lowercase identifiers. Prefer ISO 8601 UTC timestamps. Keep public descriptions concise and avoid duplicating large binary assets in JSON.

### Dataset index

| Dataset | File | Intended contents |
|---|---|---|
| Library projects | `data/library/projects.json` | Public project records |
| Public members | `data/library/public-members.json` | Opt-in public profile fields only |
| Public posts | `data/library/posts.json` | Public posts intended for publication |
| Nexora services | `data/nexora/services.json` | Public service catalogue |
| Nexora configurations | `data/nexora/configurations.json` | Non-secret feature flags and public settings |\n| Nexora private vault | `data/nexora/private-vault.json` | AES-256-GCM ciphertext envelopes only; plaintext is rejected by a dedicated schema |
| Portfolio | `data/razzaq-ventures/portfolio.json` | Public brands, products, and portfolio entries |

## 05 · Rules for data safety

Because this repository is public, every committed file must be treated as permanently discoverable and copyable.

**Never store:** passwords, password hashes, OTP codes, session IDs, API keys, access tokens, private webhook URLs, personal phone numbers, private email addresses, payment details, identity documents, private messages, or any other personal/sensitive information.

**Public member records must be opt-in.** Include only fields the person has explicitly agreed to publish. Do not use this repository as the source of truth for account identity, login, authorization, private profiles, or user sessions.

For the `nexora-private-vault` dataset, each record must be encrypted with AES-256-GCM before it reaches this repository. The 32-byte encryption key must remain outside GitHub, in a server-side secret manager. The schema rejects plaintext member fields and stores only opaque IDs, algorithm/version, IV, ciphertext, authentication tag, and timestamps. Key loss makes ciphertext unreadable; removing a record from the latest commit does not erase prior ciphertext from Git history. This is a low-volume Git-backed document store, not a high-throughput transactional database.

## 06 · Change lifecycle

1. Create or edit a JSON document in the correct domain folder.
2. Validate the document against its JSON Schema.
3. Review the diff and confirm that no private information or secrets are included.
4. Commit the change with a clear message.
5. GitHub Actions runs the validation workflow.
6. Applications read published data through GitHub's raw content endpoint or a controlled API.

Example read URL:

```text
https://raw.githubusercontent.com/razzaqinspires/nexora-json-database/main/data/library/projects.json
```

Use a pinned commit SHA or release tag when a consumer needs reproducible data rather than whatever happens to be on `main`.

## 07 · Validation and local development

Requirements: Node.js 20 or later and npm.

```bash
git clone https://github.com/razzaqinspires/nexora-json-database.git
cd nexora-json-database
npm install
npm run validate
```

The validation command checks that each registered data file parses as JSON and conforms to its matching schema. GitHub Actions runs the same check for pushes and pull requests.

## 08 · API engine

A minimal Node.js HTTP adapter is available in `src/`. It exposes `GET /health`, `GET /v1/datasets`, `GET /v1/datasets/:id`, and authenticated `PUT /v1/datasets/:id`. Writes are restricted to a fixed dataset allowlist, require the current Git blob SHA to prevent stale overwrites, enforce a 256 KB body limit, and validate against JSON Schema before creating a GitHub commit. See [docs/API.md](docs/API.md) and [docs/OPERATIONS.md](docs/OPERATIONS.md).

## 09 · Hosting platform — Vercel

**Hosting target: Vercel.** This project is intended to use Vercel for the API and dashboard hosting workflow. Railway is not part of the Nexora JSON Database deployment architecture. The similarly named `rise-crystals` service is unrelated and must not be used for this repository.

The separate Vercel project `nexora-cloud` is linked to a different repository and is not this database service. The `nexora-json-database` repository now has its own Vercel project, linked to the matching GitHub repository.

Before production integration, connect this repository to its own Vercel project, implement/verify the Vercel-compatible function entry points, configure server-only `GITHUB_TOKEN` and `NEXORA_WRITE_KEY` environment variables, and verify `/api/health` plus dataset read/write routes. Do not copy secrets into GitHub or browser code.

## 09 · Versioning & recovery

Git is the version history for this repository. Every commit records a change set; use GitHub's commit history to inspect or compare revisions. To recover a previous dataset, restore the file from a known-good commit and submit a new commit. This preserves the audit trail rather than rewriting history.

This is **versioned file storage**, not automatic point-in-time database backup. For additional resilience, schedule repository mirrors or downloadable archives in a separate location and periodically test restoration.

## 10 · Integration pattern

![Nexora architecture concept](assets/nexora-architecture.svg)

Recommended integration:

- **ARIFI-RAZZAQ-LIBRARY:** read public catalogue and public content.
- **Nexora Cloud:** expose a controlled read/write API; keep credentials server-side.
- **Web and mobile clients:** consume public JSON through a read-only endpoint.
- **WhatsApp services and bots:** retrieve public service or project metadata; never persist user credentials or private chat data here.

For writes, use a server-side adapter with strict dataset allowlists, schema validation, authorization, rate limiting, optimistic concurrency checks, and audit logging. The adapter should create commits using a narrowly scoped GitHub credential stored only as a server secret.

## 11 · Operational limitations

GitHub-backed JSON is suitable for small, mostly-read public datasets and low-frequency editorial updates. It is not suitable for high-write workloads, concurrent transactions, complex queries, private user accounts, real-time chat, payment records, or large binary objects. GitHub API rate limits, repository size, commit frequency, and file-size limits must be considered as the project grows.

Do not describe this repository as a production transactional database. It is a **public data repository with Git-based versioning**.

## 12 · Documentation visuals

The visual assets in `assets/` are conceptual illustrations of the proposed system. They are not screenshots of a deployed dashboard or proof that every integration is live. Product screenshots should replace or supplement these illustrations only after the corresponding interface exists.

![Nexora documentation preview concept](assets/nexora-readme-preview.svg)

## 13 · Database Control Center

A static administration interface is available in [`dashboard/`](dashboard/). It provides a public dataset explorer, JSON viewer, revision metadata, recent commit activity, and an editor that submits writes through the authenticated server API. The dashboard never receives the GitHub repository token. See [dashboard setup](dashboard/README.md). It is source code and is not yet deployed as a public website.

## 14 · Roadmap

- [x] Establish public repository and domain-based folder layout
- [x] Define initial JSON datasets and schemas
- [x] Add local validation utility
- [x] Add GitHub Actions validation
- [x] Add a secured server-side write adapter source
- [ ] Add automated scheduled archive export
- [ ] Add consumer API and integration tests
- [x] Build the initial Database Control Center interface
- [ ] Deploy the Control Center to GitHub Pages or another static host
- [ ] Publish real application screenshots after UI implementation

## 15 · License & ownership

Unless a separate license file states otherwise, no broad reuse license is granted by this documentation. Add an explicit license before inviting external reuse. Project architecture and branding are maintained as part of the Razzaq Ventures / Nexora Cloud ecosystem.

---

<div align="center">

**NEXORA CLOUD · PUBLIC JSON DATABASE**

Part of the ARIFI-RAZZAQ-LIBRARY ecosystem · A Razzaq Ventures project

[Repository](https://github.com/razzaqinspires/nexora-json-database) · [Issues](https://github.com/razzaqinspires/nexora-json-database/issues)

</div>
