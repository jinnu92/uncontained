# Container Security Lab

Hands-on container and Kubernetes security training for the security team. It runs locally and works offline.

- **Container security track (7 modules):** short lessons, each with a terminal lab in the browser, ending with
  turning lab results into findings.
- **Kubernetes assessment track (20 modules):** a full assessment, from scoping to a blind capstone, practised on
  your own kind cluster running Kubernetes Goat plus Gatekeeper, Flux, Argo CD, a Git server and a registry.

Each module has:
- a lesson
- keyword cards (definition, real-life example, what it means in practice)
- a quiz with explanations
- a practical lab with a flag to capture or a fix to verify

Progress is kept in your browser.

> Step 1 status: container labs run in **mock mode**: the terminal answers from each module's lab script and
> no containers start. The real lab engine comes in step 2 (see [Roadmap](#roadmap)).

## Quick start

You need Docker with Compose (on macOS: Colima, not Docker Desktop) and git.

```bash
git clone <this repo> container-security-lab && cd container-security-lab
docker compose up -d --build
open http://127.0.0.1:3000
```

### Kubernetes track: one-command practice cluster

The Kubernetes lessons need a local cluster. Install `kind`, `kubectl`, `helm` and `jq` (macOS:
`brew install kind kubectl helm jq`), give Docker enough room (`colima start --cpu 6 --memory 12 --disk 80`), then:

```bash
./setup.sh                      # everything below + the app (safe to re-run; 15–25 minutes the first time)
./setup.sh --no-app             # the practice cluster only
./setup.sh --scenario <slug>    # re-seed one module's lab (folder name in lab/scenarios)
./setup.sh --status             # what's running
./setup.sh --teardown           # stop the app, optionally delete the cluster
```

`setup.sh` takes these steps:
- **Context gate:** every kubectl and helm call uses `.lab/kubeconfig-local` and stops unless the context is `kind-seclab`. Your `~/.kube/config` is never read.
- **Images:** pulls every lab image (Goat, the platform tools, and any image named in `lab/` YAML or a scenario's `images.txt`) with your Docker and copies them into the kind node. This works behind TLS-inspecting proxies and avoids pulls from inside the cluster.
- **Apple Silicon:** rebuilds images that list arm64 twice as single-platform copies.
- **Audit logging:** the cluster is created from `lab/kind/cluster.yaml.tmpl` with the API server's audit log
  on (policy: `lab/kind/audit/audit-policy.yaml`; log: `/var/log/kubernetes/audit/audit.log` on the node).
  A cluster made by an older `setup.sh` lacks it: setup explains and asks y/N before recreating it
  (or set `SECLAB_RECREATE=yes`).
- **Platform:** installs Gatekeeper v3.24.0, Flux v2.10.2 and Argo CD v3.6.7 from manifests vendored in
  `lab/vendor/` (checksums verified against `lab/vendor/SHA256SUMS` before applying; sources in
  `lab/vendor/SOURCES.md`), plus a Git server (Gitea) and an unauthenticated image registry in the
  `platform` namespace (`lab/platform/`).
- **Scenarios:** seeds each module's lab from `lab/scenarios/<slug>/` (kustomize plus an optional `seed.sh`).
- **Manifests:** deploys pinned, patched Goat manifests from `lab/k8s-goat/`. `system-monitor` and `hunger-check` run `sleep infinity` because their web terminal is amd64-only; the lessons use `kubectl exec` instead.

In every terminal you use for the lessons:

```bash
export KUBECONFIG="$PWD/.lab/kubeconfig-local"
kubectl config current-context     # must print kind-seclab
```

## Safety rules

1. **Practice only on your own laptop.** Kubernetes Goat is deliberately vulnerable. kind runs the cluster as a privileged container in your Docker VM, so Goat's escape lessons reach that VM. That is fine for a personal laptop and never fine for a shared server.
2. **Never run Goat's `access-kubernetes-goat.sh`.** It listens on `0.0.0.0` and would expose the vulnerable apps to your office network or VPN. Use `kubectl port-forward --address 127.0.0.1 ...`.
3. **Never point lesson commands at a real cluster.** If `kubectl config current-context` isn't `kind-seclab`, stop.
4. **Real assessments need written approval and an agreed scope.** On real engagements, record Secret names and who can read them, never their values.
5. **This repository contains the lab answers.** Cluster-lab flags are stored only as SHA-256 in `content/` and
   gzip+base64 in `lab/scenarios/`. The simulated terminal labs show their flag in `lab/mock.json` (the app
   answers from the server, so learners in the browser can't read it). The capstone's answer key is in its
   `debrief.mdx`. Learners who want the challenge
   should not read those folders.

## Using this course to assess people

The course is built for self-study, so **captured flags and the progress dashboard are not evidence of skill**:
- Every learner installs the whole repository, answers included (see safety rule 5).
- Each learner is cluster-admin on their own practice cluster, so they can read a planted flag directly
  instead of using the lab's technique.
- Progress is kept in the browser and can be edited; the dashboard's "Unlock all (instructors)" switch skips the module order.

To check what someone can actually do, use one of these instead:
1. **The capstone findings report.** Ask for the written report from `k8s-19-capstone-blind-assessment`: each
   issue with its evidence command and real output, severity with reasoning, OWASP Kubernetes Top 10 2025
   mapping and fix, plus the attack chain. Compare it with the module's `debrief.mdx`. A report copied from the
   answer key shows, because the evidence must come from the learner's own cluster.
2. **A live session.** Watch the learner do one lab, or the capstone within its two-hour time-box, on a
   screen share.
3. **A scenario they have not seen.** For a formal exam, seed a cluster from a scenario folder that is not in
   the copy of the repository the learners have (same format as `lab/scenarios/`), so no answers ship with it.

## Security model of the app itself

| Piece | Protection |
|---|---|
| Web app (`web`) | Listens on **127.0.0.1:3000 only**. Runs as a non-root user (1000) on a read-only filesystem with all Linux capabilities dropped and `no-new-privileges`. Has memory, CPU and pid limits. **No Docker socket.** `content/` is mounted read-only. |
| Lab API | Accepts same-origin JSON requests only. Every input is validated: slug pattern, UUID session ids, length limits. Flags are stored only as SHA-256 hashes and compared in constant time. |
| Lesson content | MDX is compiled with JavaScript expressions blocked (`blockJS`), so content from merge requests can use only the listed components. |
| Lab engine (`lab-engine`, step 2) | A separate Docker-in-Docker daemon, reachable only over TLS on an internal network, with no published ports. It is opt-in: `docker compose --profile labs up -d`. |
| npm | `ignore-scripts=true`: package install scripts never run. Exact versions are pinned in the lockfile. |

**Docker-in-Docker is not a boundary for escape labs.** It must run privileged, so a lab container that escapes
lands in it and can reach the Docker VM underneath as root. That is why modules marked
`"isolation": "sandboxed"` (for example module 1, the privileged-container escape) must only ever run under a
sandboxing runtime (gVisor, Sysbox) or in a dedicated VM. The step 2 engine has to refuse them on plain DinD.

### Behind a TLS-inspecting proxy

If `npm ci` fails during `docker compose build` with certificate errors, put your company's root CA as a `.pem` file
in `certs/`. That folder is gitignored, and the build trusts any `.pem` in it. For example, on macOS:

```bash
security find-certificate -a -c "<Your proxy CA name>" -p /Library/Keychains/System.keychain > certs/corporate-root-ca.pem
```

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
7. Run `npm run validate`, then open a merge request.

Content is read on every request. With `docker compose up`, `content/` is mounted, so edits appear when you refresh.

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
- SQLite progress, if the team wants a shared scoreboard.
- GitLab CI: lint, typecheck, validate, build, and an image scan of the app itself.

## Credits

- [Kubernetes Goat](https://github.com/madhuakula/kubernetes-goat) by Madhu Akula (MIT): the Kubernetes practice scenarios.
- [kube-bench](https://github.com/aquasecurity/kube-bench) by Aqua Security (Apache-2.0).
- Incidents cited in lessons are public, documented cases. Each module links its sources under **References**;
  figures are approximate where reports vary.
- The in-app **Credits** page (`/credits`) lists the labs, standards and libraries used.
- Licences of every bundled package: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
