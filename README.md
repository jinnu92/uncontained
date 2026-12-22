# Container Security Lab

Learn container and Kubernetes security by breaking things on your own laptop, then fixing them.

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
| **1. Container security** | 7 | Docker only | Container escapes and privileged flags, image hardening, seccomp/AppArmor/capabilities, secrets and supply chain, network and runtime defence, reviewing a Docker host, writing findings |
| **2. Kubernetes assessment** | 20 | A local practice cluster (see below) | Scoping, recon, pod security, admission control, RBAC and privilege escalation, secrets, control plane, registries, assume-breach, network, cloud, node escape, GitOps (Flux, Argo CD), CI/CD, audit logs and detection, tools, reporting, and a blind capstone |

Each module has:
- learning objectives (what you can do by the end)
- a lesson, keyword cards and a quiz that explains every answer
- a hands-on lab, with hints and an opt-in full solution if you get stuck
- links to the sources behind it

Each track also has a review quiz: 10 random questions from all its modules, to check what has stuck.

**Where to start:** do the container track first, in order. It runs on any laptop and teaches the
building blocks the Kubernetes track relies on. Progress is saved in your browser.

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

| (approximate) | Container track | Kubernetes track |
|---|---|---|
| CPU / memory for Docker | 2 CPU, 4 GB | **6 CPU, 12 GB** |
| Free disk | ~5 GB | **~80 GB** |
| First setup time | a few minutes | **15–25 minutes** |

- **macOS:** developed and tested here. Use [Colima](https://github.com/abiosoft/colima) as your Docker engine:
  some Kubernetes lessons give `colima` commands for tuning the Docker VM. Apple Silicon is supported.
- **Linux:** should work with Docker Engine and the Compose plugin. Skip the `colima` steps and replace `open`
  with your browser. Not regularly tested.
- **Windows:** use WSL2 with Docker inside it. Not tested.

## Quick start: container track

You need git and Docker with Compose.

```bash
git clone https://github.com/jinnu92/container-security-lab.git
cd container-security-lab
docker compose up -d --build        # builds and starts the web app on 127.0.0.1 only
open http://127.0.0.1:3000          # Linux: xdg-open, or paste the URL into your browser
```

Click **Start learning** and begin with Module 01.

> **About the container-track terminal:** the in-browser terminal is **simulated**. It recognises the commands
> each lab is built around and replies with realistic output; no real containers start. If a command you
> know is valid is not recognised, type `hint` in the terminal: hints go from a general nudge to the exact command.
> Real container labs are on the [roadmap](docs/contributing.md#roadmap).

Stop the app with `docker compose down`.

## Kubernetes track: one-command practice cluster

Install `kind`, `kubectl`, `helm` and `jq` (macOS: `brew install kind kubectl helm jq`), give Docker enough room
(macOS: `colima start --cpu 6 --memory 12 --disk 80`), then:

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

- [docs/cheatsheet-container.md](docs/cheatsheet-container.md) and [docs/cheatsheet-kubernetes.md](docs/cheatsheet-kubernetes.md): one-page command references to take into a real assessment
- [docs/kubernetes-setup.md](docs/kubernetes-setup.md): what `setup.sh` does, options, corporate proxies
- [docs/instructors.md](docs/instructors.md): running this course for a team and assessing learners
- [docs/contributing.md](docs/contributing.md): adding or changing a module, development, repository layout, roadmap
- [docs/security-model.md](docs/security-model.md): how the app itself is hardened

## Credits

- [Kubernetes Goat](https://github.com/madhuakula/kubernetes-goat) by Madhu Akula (MIT): the Kubernetes practice scenarios.
- [kube-bench](https://github.com/aquasecurity/kube-bench) by Aqua Security (Apache-2.0).
- Incidents cited in lessons are public, documented cases. Each module links its sources under **References**;
  figures are approximate where reports vary.
- The in-app **Credits** page (`/credits`) lists the labs, standards and libraries used.
- Licences of every bundled package: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
