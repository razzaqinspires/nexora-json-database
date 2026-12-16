# Operations Runbook

## Hosting platform

Vercel hosts this API. GitHub Contents API stores versioned JSON documents in this repository. The Nexora Cloud application is a separate Vercel project and calls this API over HTTPS.

## Required Vercel environment variables

- GITHUB_TOKEN — fine-grained personal access token restricted to nexora-json-database with Contents read/write.
- NEXORA_WRITE_KEY — independent high-entropy write credential shared only with Nexora Cloud.
- GITHUB_REPOSITORY_OWNER=razzaqinspires
- GITHUB_REPOSITORY_NAME=nexora-json-database
- GITHUB_BRANCH=main for Production.

Use sensitive environment-variable type for both credentials. Do not prefix them with NEXT_PUBLIC_, VITE_, or any client-exposed prefix. After changing environment variables, redeploy the project.

## Deployment and verification

1. Deploy the intended branch to Vercel.
2. Confirm GET /api/health returns 200 and writeReady=true.
3. Confirm GET /api/v1/datasets/nexora-private-vault returns the current dataset and SHA.
4. Use an authenticated controlled write with a current SHA.
5. Read the dataset again and verify the returned commit and ciphertext-only envelope.
6. Run the repository integrity workflow after schema changes.
7. Verify production uses main; Preview branch deployments must be configured to write to their matching feature branch.

## GitHub credential

Create a fine-grained token restricted to this repository. Grant only Contents: Read and write. Store it directly in the Vercel project as GITHUB_TOKEN. Never paste it into chat, commit it, or put it in frontend variables.

## Recovery and key custody

Git history provides revision history and rollback for JSON documents, but it is not a substitute for an independent backup. The private vault's AES-256-GCM encryption key is held by Nexora Cloud, not this repository. Back it up securely offline. Loss of the key makes ciphertext unreadable. Key rotation requires a versioned migration that can decrypt old records and re-encrypt them. Removing a record from the latest document does not erase historical ciphertext.
