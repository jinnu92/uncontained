<h1 align="center">
  <img src="docs/images/brand/banner.png" alt="Uncontained: hands-on container and Kubernetes security labs" width="100%">
</h1>

<p align="center">
  <a href="https://github.com/jinnu92/uncontained/actions/workflows/ci.yml"><img alt="CI: lint, build, audit and image scan" src="https://github.com/jinnu92/uncontained/actions/workflows/ci.yml/badge.svg"></a>
  <a href="https://github.com/jinnu92/uncontained/actions/workflows/codeql.yml"><img alt="CodeQL" src="https://github.com/jinnu92/uncontained/actions/workflows/codeql.yml/badge.svg"></a>
  <a href="https://scorecard.dev/viewer/?uri=github.com/jinnu92/uncontained"><img alt="OpenSSF Scorecard" src="https://api.scorecard.dev/projects/github.com/jinnu92/uncontained/badge"></a>
  <a href="SECURITY.md"><img alt="Security policy" src="https://img.shields.io/badge/security-policy-brightgreen"></a>
  <a href="LICENSE"><img alt="MIT licence" src="https://img.shields.io/badge/license-MIT-blue"></a>
</p>

**Hands-on container and Kubernetes security labs.** Learn container and Kubernetes security by breaking things on your own laptop, then fixing them.

Each module pairs a short lesson with a hands-on lab: find the weakness, capture the flag, apply the fix. It all
runs locally in your browser at `http://127.0.0.1:3000`, works offline, and nothing leaves your machine.

![Dashboard: two tracks, progress, and a 3D model of a container host](docs/images/dashboard.png)

## Who this is for

- Security engineers, pentesters and auditors who need to assess containers or Kubernetes
- Developers and platform/DevOps engineers who want to know what "secure by default" actually means
- Anyone preparing to do a first Kubernetes security assessment

**You should already be comfortable with:**
- the Linux command line (`ls`, `grep`, `cat`, file permissions, processes)
- basic Docker (`docker run`, `docker ps`, what an image is)
- for the Kubernetes track: basic `kubectl` (`get`, `describe`, `exec`) and reading YAML

No prior security experience is needed. Every module explains its terms with keyword cards.

## What you will learn

| Track | Modules | What you need | Topics |
|---|---|---|---|
| **0. Foundations** (optional, beta) | 8 | nothing but the app | What Docker, images, Compose, Kubernetes, kubectl, kind and Helm are, plus the platform tools (Kubernetes Goat, Gatekeeper, Flux, Argo CD, Gitea, a registry) and security tools (trivy, kube-bench, kubescape, cosign, syft, Falco) the labs use |
| **1. Container security** | 7 | Docker only | Container escapes and privileged flags, image hardening, seccomp/AppArmor/capabilities, secrets and supply chain, network and runtime defence, reviewing a Docker host, writing findings |
| **2. Docker security** (optional, advanced, beta) | 8 | nothing but the app | Rootless Docker and user-namespace remapping, resource limits and DoS, published ports and the host firewall, Docker networks, reviewing Compose files, BuildKit secrets and build-cache leaks, registry credentials and image trust, logs, runtime detection and runtime CVEs |
| **3. Kubernetes assessment** | 20 | A local practice cluster (see below) | Scoping, recon, pod security, admission control, RBAC and privilege escalation, secrets, control plane, registries, assume-breach, network, cloud, node escape, GitOps (Flux, Argo CD), CI/CD, audit logs and detection, tools, reporting, and a blind capstone |

**Beta:** Foundations and Docker security are new and still waiting for an expert review
([reviewer checklist](docs/review-checklist.md)). Spot a mistake? Use **Report a problem** at the end of any module.

Each module has:
- learning objectives (what you can do by the end)
- a lesson, keyword cards and a quiz that explains every answer
- a hands-on lab, with hints and an opt-in full solution if you get stuck
- links to the sources behind it

Each track also has a review quiz: 10 random questions from all its modules, to check what has stuck.

**Where to start:** new to containers or Kubernetes? Do **Foundations** first: plain-language lessons and simulated
labs, no setup beyond the app. Already know Docker and kubectl? Skip it and start the **container security**
track, then the **Kubernetes assessment** track. Want more depth on Docker hosts? Take the optional **Docker
security** track after the container track. Foundations and Docker security are optional and not needed for the
certificate.

## Track your progress, then get a certificate

- **As you go:** module cards show how far you are (*In progress*, *Done*), Kubernetes labs have a tick-box per
  step with a progress bar, and the dashboard's **Continue** button takes you back to where you left off.
- **Your progress page** (`/progress`) lists every module: status, lab steps, best quiz score, flag and
  whether you opened the solution. **Export** a backup file and **import** it in another browser or after
  a reinstall: progress is kept in your browser only.
- **Certificate:** finish all 27 security modules and you get a **self-paced certificate of completion** with
  your name, your stats, the date, a reference number and a link to this course. Finished the optional
  Foundations or the advanced Docker security track too? Each one you finish is listed on the certificate and
  counted (up to 43 modules). Choose a light or dark style, then **download it as a PNG**,
  print it or save it as a PDF, **share it on LinkedIn** (a ready-made post with a link to this repo) or **add it
  to your LinkedIn profile** under Licenses & certifications.

![Self-paced certificate of completion: learner name, course, modules completed, flags, quiz score, date and reference, marked self-paced and unverified](docs/images/certificate.png)

> **The certificate is self-paced and unverified.** Progress is recorded by you, in your own browser, and nobody
> checks it; the reference number can't be looked up anywhere. It records that you worked through the course
> material, not that you passed a supervised exam or an assessment of skill. For assessing people, see
> [docs/instructors.md](docs/instructors.md).

## What a module looks like

Theory on the left, a hands-on lab on the right:

![Module 1 lesson next to its lab, before the lab starts](docs/images/lesson.png)

The lab terminal: investigate, get progressive hints, then submit the flag you find.

![Lab terminal showing capability checks inside a privileged container](docs/images/lab-terminal.png)

Every module also has keyword cards (definition, real-life comparison, what it means in practice) and a quiz
that explains each answer:

<table>
  <tr>
    <td width="50%"><img src="docs/images/keywords.png" alt="Keyword cards for Container, Kernel and Namespace"></td>
    <td width="50%"><img src="docs/images/quiz.png" alt="Quiz question answered, with its explanation"></td>
  </tr>
</table>

## Hardware and platform

Foundations and the container track need only the app (2 CPU, 4 GB for Docker). The Kubernetes track needs the
practice cluster:

| (approximate) | Container track | Kubernetes track |
|---|---|---|
| CPU / memory for Docker | 2 CPU, 4 GB | **6 CPU, 12 GB** |
| Free disk | ~5 GB | **~80 GB** |
| First setup time | a few minutes | **15–25 minutes** |

**Step-by-step install for each OS: [docs/install.md](docs/install.md)** (with a check command at the end).

| | macOS | Linux | Windows 10/11 |
|---|---|---|---|
| Docker | [Colima](https://github.com/abiosoft/colima) (`brew install colima docker docker-compose`) | Docker Engine + Compose plugin | Docker Desktop (WSL 2 backend) or Docker Engine in WSL2 |
| Where to run commands | Terminal | Terminal | **Ubuntu (WSL2) terminal** |
| Where to clone | under your home folder | anywhere | **inside WSL** (`cd ~`), not on `C:` |
| Open the app | `open http://127.0.0.1:3000` | `xdg-open http://127.0.0.1:3000` | <http://localhost:3000> in your Windows browser |
| Tested | yes, Intel and Apple Silicon | follows Docker's and kind's official steps | follows Microsoft's and Docker's official steps |

## Quick start: container track

You need git and Docker with Compose ([install guide](docs/install.md)). The same commands work on macOS,
Linux and Windows (in the Ubuntu/WSL2 terminal):

```bash
cd ~
git clone https://github.com/jinnu92/uncontained.git
cd uncontained
docker compose up -d --build        # first build takes a minute or two; the app listens on 127.0.0.1 only
```

Then open the app:

- macOS: `open http://127.0.0.1:3000`
- Linux: `xdg-open http://127.0.0.1:3000`
- Windows: go to <http://localhost:3000> in your browser

Click **Start learning** and begin with Module 01.

> **About the container-track terminal:** the in-browser terminal is **simulated**. It recognises the commands
> each lab is built around and replies with realistic output; no real containers start. If a command you
> know is valid is not recognised, type `hint` in the terminal: hints go from a general nudge to the exact command.
> Real container labs are on the [roadmap](docs/contributing.md#roadmap).

Stop the app with `docker compose down`.

## Kubernetes track: one-command practice cluster

Install `kind`, `kubectl`, `helm` and `jq` and give Docker 6 CPU, 12 GB memory and ~80 GB disk
([install guide](docs/install.md); macOS: `colima start --cpu 6 --memory 12 --disk 80`; Linux and WSL2 also need the
file-watch limits from the guide). Then, from the project folder:

```bash
./setup.sh                      # practice cluster + the app (safe to re-run)
./setup.sh --status             # what's running
./setup.sh --teardown           # stop the app, optionally delete the cluster
```

In every terminal you use for the lessons:

```bash
export KUBECONFIG="$PWD/.lab/kubeconfig-local"
kubectl config current-context     # must print kind-seclab
```

The cluster runs [Kubernetes Goat](https://github.com/madhuakula/kubernetes-goat) (deliberately vulnerable apps)
plus Gatekeeper, Flux, Argo CD, a Git server and a registry. What `setup.sh` does, its other options and
troubleshooting: [docs/kubernetes-setup.md](docs/kubernetes-setup.md).

## Safety rules

1. **Practice only on your own laptop.** Kubernetes Goat is deliberately vulnerable, and the escape lessons reach
   the Docker VM underneath. Fine for a personal laptop; never fine for a shared server.
2. **Never run Goat's `access-kubernetes-goat.sh`.** It listens on `0.0.0.0` and would expose the vulnerable apps
   to your network. Use `kubectl port-forward --address 127.0.0.1 ...`.
3. **Never point lesson commands at a real cluster.** If `kubectl config current-context` isn't `kind-seclab`, stop.
4. **Real assessments need written permission and an agreed scope.** The techniques here are for systems you
   are authorised to test.

## Spoilers

This repository contains the answers. If you want the challenge, **don't browse `content/modules/*/lab/`,
`content/modules/*/debrief.mdx` or `lab/scenarios/`**. Work through the app instead: the lessons are written to
be used there, and some modules put most of their material in the app's interactive panes.

## More documentation

- [docs/review-checklist.md](docs/review-checklist.md): what an expert reviewer should check in the beta tracks
- [docs/install.md](docs/install.md): installing on macOS, Linux and Windows (WSL2), and common problems
- [docs/cheatsheet-container.md](docs/cheatsheet-container.md) and [docs/cheatsheet-kubernetes.md](docs/cheatsheet-kubernetes.md): one-page command references to take into a real assessment
- [docs/kubernetes-setup.md](docs/kubernetes-setup.md): what `setup.sh` does, options, corporate proxies
- [docs/instructors.md](docs/instructors.md): running this course for a team and assessing learners
- [docs/contributing.md](docs/contributing.md): adding or changing a module, development, repository layout, roadmap
- [docs/security-model.md](docs/security-model.md): how the app itself is hardened

## Security

Found a security problem in the app itself (not in the deliberately vulnerable labs)? Please report it privately:
see [SECURITY.md](SECURITY.md).

How the project checks itself:
- **On every push:** lint, typecheck, content validation, a production build, `npm audit` of production
  dependencies, and a **Trivy** scan of the app's Docker image that fails on fixable high or critical issues.
- **CodeQL** code scanning and the **OpenSSF Scorecard** (security practices score).
- **Dependabot** for npm, Docker and GitHub Actions updates. All GitHub Actions are pinned to commit SHAs.
- The app runs as a non-root user on a read-only filesystem with no Linux capabilities and no package manager in
  the image ([security model](docs/security-model.md)).

## Credits

- [Kubernetes Goat](https://github.com/madhuakula/kubernetes-goat) by Madhu Akula (MIT): the Kubernetes practice scenarios.
- [kube-bench](https://github.com/aquasecurity/kube-bench) by Aqua Security (Apache-2.0).
- Incidents cited in lessons are public, documented cases. Each module links its sources under **References**;
  figures are approximate where reports vary.
- The in-app **Credits** page (`/credits`) lists the labs, standards and libraries used.
- Licences of every bundled package: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
