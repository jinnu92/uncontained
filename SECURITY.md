# Security policy

Uncontained is a training course. Parts of it are **deliberately vulnerable on purpose**: the practice cluster
runs Kubernetes Goat, and lab scenarios plant weak settings and fake secrets for learners to find. Those are not
security bugs. Please don't report them.

## What to report

- A way for the app itself (the web app on `127.0.0.1:3000`) to be attacked: for example cross-site scripting,
  reaching the lab API from another site, reading a flag or answer key without solving the lab, or escaping the
  app container's restrictions.
- `setup.sh` or the lab manifests doing something unsafe on the learner's machine beyond what the lessons
  describe (for example exposing a vulnerable service beyond `127.0.0.1`, or touching a cluster other than
  `kind-seclab`).
- A real secret (not a lab flag or lab password) committed to the repository.
- A vulnerable dependency that actually affects the app.

## How to report a vulnerability

Please **don't open a public issue** for a security problem.

Report it privately through GitHub's private vulnerability reporting:
**<https://github.com/jinnu92/uncontained/security/advisories/new>**
(or the repository's **Security** tab → **Report a vulnerability**).

Please include:
- what you found and where (file, page or command)
- steps to reproduce it
- the impact you expect, and any fix you suggest

## Disclosure process and timeline

| Step | Target |
|---|---|
| Acknowledge your report | within 7 days |
| Confirm the issue and agree on severity with you | within 14 days |
| Release a fix (critical and high issues first) | within 90 days of the report |
| Publish a GitHub security advisory | when the fix is released |

We follow coordinated disclosure: please give us the time above to fix the vulnerability before you share
details publicly. If a fix needs longer, we'll tell you why and agree a new date with you. You'll be credited in
the advisory and release notes unless you'd rather stay anonymous.

## Supported versions

Only the latest version on the `main` branch is supported.

## How the project protects itself

- The app runs as a non-root user on a read-only filesystem with all Linux capabilities dropped, listens on
  `127.0.0.1` only and has no access to your Docker socket ([security model](docs/security-model.md)).
- npm install scripts never run (`.npmrc`), and dependency versions are pinned.
- CI lints, type-checks, validates the course content, builds the app, audits production dependencies and scans
  the app's container image with Trivy on every push. CodeQL code scanning and OpenSSF Scorecard run on the
  public repository.
- Dependabot watches npm, Docker and GitHub Actions dependencies. GitHub Actions are pinned to commit SHAs.
