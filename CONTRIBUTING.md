# Contributing

## Before editing data
1. Confirm the dataset belongs in the selected domain folder.
2. Keep identifiers stable and timestamps in ISO 8601 UTC.
3. Validate JSON locally with `npm run validate`.
4. Review the full diff for personal information, credentials, tokens, and secrets.
5. Use a focused commit message and explain non-obvious data changes.

## Public data policy
This repository is public. Submit only information intended for unrestricted publication and only publish personal profile fields with explicit consent. Never submit authentication data, private contact details, session data, payment data, private messages, or secrets.

## Schema changes
Update the relevant JSON Schema and example data together. Include a migration note in the pull request when a change is not backward-compatible.

## Pull requests
Describe the purpose, affected datasets, compatibility impact, validation performed, and rollback approach. GitHub Actions must pass before merge.
