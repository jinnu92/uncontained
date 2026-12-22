# Contributing

## Repository layout

```
├─ docker-compose.yml          web app (default) + isolated lab engine (profile "labs")
├─ Dockerfile                  multi-stage Next.js build, non-root runtime
├─ setup.sh                    kind + Kubernetes Goat + app, in one command
├─ content/
│  ├─ tracks.json              track order and descriptions
│  └─ modules/<slug>/          one folder per module (the folder name is the URL)
│     ├─ module.json           title, track, order, difficulty, lab settings, flag hash
│     ├─ lesson.mdx            the theory (Markdown + a few components)
│     ├─ terms.json            keyword cards
│     ├─ quiz.json             multiple-choice questions with explanations
│     ├─ references.json       sources behind the lesson (shown at the end of the lesson)
│     ├─ debrief.mdx           optional answer key, sent to the browser only after the module's flag is submitted
│     └─ lab/                  mock.json (terminal labs) or steps.json (cluster labs),
│                              plus Dockerfile / verify.sh for the step 2 engine
├─ lab/
│  ├─ k8s-goat/                pinned Goat v2.3.0 manifests + metadata-db chart (MIT, see licence file)
│  ├─ kind/                    cluster config template + audit policy
│  ├─ vendor/                  pinned upstream installs (Gatekeeper, Flux, Argo CD) + SHA256SUMS
│  ├─ platform/                in-cluster Git server and registry shared by several modules
│  ├─ scenarios/<slug>/        per-module seeded lab resources (see its README)
│  └─ tools/                   kube-bench job (pinned v0.17.0)
├─ scripts/
│  ├─ validate-content.mjs     npm run validate
│  ├─ third-party-notices.mjs  npm run notices (writes THIRD_PARTY_NOTICES.md)
│  └─ port-k8s-course.mjs      one-time import of the original HTML course
├─ docs/                       setup, instructor, contributor and security-model docs
└─ src/                        Next.js app (App Router, TypeScript, Tailwind, Framer Motion, React Three Fiber)
```

## Adding or changing a module

You don't need to change any code: copy a module folder and edit the files.

1. Copy `content/modules/c2-image-hardening` to `content/modules/<new-slug>`.
2. Edit `module.json`:
   - set `track` and `order`
   - choose `lab.type`: `mock-terminal` or `external`
   - choose `lab.verify`: `flag`, `fix` or `none`
   - for a flag, store only its hash: `printf '%s' 'CSL{your-flag}' | shasum -a 256`
3. Write `lesson.mdx`. You can use Markdown, tables and fenced code with a title (```` ```dockerfile title="Dockerfile" ````). These components are available:
   - `<Callout type="note|tip|warn|incident" title="...">...</Callout>`
   - `<Compare>` wrapping two code blocks (vulnerable, then hardened)
   - `<SeverityMatrix />`
   - `<FindingBuilder />`

   JavaScript expressions (`{...}`) are blocked. Escape a literal brace outside code as `\{`.
4. In `terms.json`, `quiz.json` and `lab/*.json`, plain-text fields may use `` `code` `` and `**bold**`.
5. For mock labs, write `lab/mock.json`:
   - `hints`: progressive nudges, general first and the exact command last; `help` only ever lists tool names
   - `cmd` lists the exact commands accepted (whitespace is normalised)
   - `out` is the output
   - `outFixed` is the output after the fix
   - `"fix": true` marks the command that applies the fix
6. Add `references.json`: one entry per source (`incident`, `standard`, `tool` or `guide`), https links only,
   with `supports` saying which claim it backs. Cite the original report for every incident and figure, and
   use current editions: OWASP Kubernetes Top 10 **2025** numbering, CIS Docker 1.9.1, CIS Kubernetes 2.1.0.
7. Run `npm run validate`, then open a pull request.

Content is read on every request. To see edits on refresh, start the app with the dev override, which
serves `content/` live from your folder (on macOS with Colima, keep the project under your home folder):

```bash
docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d --build
```

Plain `docker compose up` uses the lessons built into the image, so rebuild (`--build`) to see changes.

## Development

```bash
npm ci                # needs Node 20.9+; install scripts are disabled by .npmrc
npm run dev           # http://127.0.0.1:3000
npm run lint && npm run typecheck && npm run validate && npm run build
npm run notices       # after changing dependencies: regenerates THIRD_PARTY_NOTICES.md
```

## Roadmap

- **Step 2, real labs:**
  - a dockerode engine against `lab-engine`, with an xterm.js websocket bridge
  - containers that start with no network, resource limits and auto-removal
  - `verify.sh` run against real state
  - a sandboxed runtime for escape labs
- SQLite progress, for a shared scoreboard.
- CI: lint, typecheck, validate, build, and an image scan of the app itself.
