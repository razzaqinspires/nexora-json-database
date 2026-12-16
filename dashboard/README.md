# Nexora Database Control Center

A static, responsive dashboard for the public Nexora JSON Database repository.

## Features

- Browse the registered public datasets.
- Inspect formatted JSON and revision metadata.
- Search the dataset index.
- View recent Git commit activity.
- Configure a server API base URL for the current page session.
- Edit and submit a dataset through the authenticated Nexora API.
- Never receives or stores the GitHub token. The write key is held in the page's memory and cleared after a successful write.

## Run locally

Serve the repository root with any static HTTP server, then open `/dashboard/`. For example:

```bash
npx serve .
```

The dashboard reads public files and commit history from GitHub's public API. Writes require the Nexora API to be deployed on Vercel and configured with server-only `GITHUB_TOKEN` and `NEXORA_WRITE_KEY`. Railway is not part of this deployment. The exact `nexora-json-database` repository still needs its own Vercel project connection; do not assume the separate `nexora-cloud` project is the API host.

## Publish

This directory can be published as a static site using GitHub Pages or any static hosting provider. It does not require a paid database service.

## Security

This is a public-data administration interface, not an identity-management console. Do not store secrets or private records in the repository. Protect the API with HTTPS, rotate the write key if exposed, and restrict write access to trusted operators. The write key is not persisted to localStorage or sessionStorage.
