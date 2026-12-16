# Operations Runbook

## Local run

```bash
npm install
npm run validate
npm test
cp .env.example .env
# Fill secrets locally, then:
npm start
```

## GitHub credential

Create a fine-grained token restricted to this repository. Grant only Contents read/write. Store it as a secret in the hosting provider. Never place it in client-side variables or commit it to Git.

## Deploy

Deploy the Node.js service on a host that supports persistent environment variables and HTTPS. Set the variables from `.env.example`. Configure a health check against `/health`. Do not deploy an unauthenticated write endpoint.

## Recovery

Use GitHub commit history to identify a known-good dataset revision. Restore the JSON file contents in a new commit, then run the validation workflow. Keep an independent archive if operational recovery objectives require protection beyond Git history.
