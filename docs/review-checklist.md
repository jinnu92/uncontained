# Reviewer checklist: Foundations and Docker security (beta)

These two tracks (16 modules) are new. Every lab has been tested end to end (each solution reaches its flag or
verified fix), but the lessons have not had an expert read. This list is what to check, so a reviewer who knows
Docker and Kubernetes security can do a focused pass in about 1–2 hours instead of reading everything cold.

**How to review:** for each module, read `lesson.mdx` and skim `lab/mock.json` in `content/modules/<slug>/`.
Tick the items below, fix or note anything wrong, then remove `"beta": true` from the track in
`content/tracks.json` (that removes the "Beta · under review" labels). To see a lab, open the module in the app
with **Unlock all (instructors)** ticked on the dashboard.

Legend: **Check** = not confirmed from an official source, please verify. **Tested** = confirmed on a real
Docker 29 / kubectl 1.37 host while building the course.

---

## Applies to every module

- [ ] **Simulated output is illustrative.** Version numbers, image IDs, git commits, dates and log lines in
      `lab/mock.json` are invented but meant to look like the current tools. The terminal now says so. Flag any
      output that would mislead a learner about how the real tool behaves (not just exact numbers).
- [ ] **CIS Docker Benchmark 1.9.1 wording.** The benchmark needs a login, so the lessons quote recommendation
      titles from older editions and deliberately give no control numbers. Check the titles still match 1.9.1.
- [ ] **Severity reasoning** in each "how to rate and report it" section is the writer's judgement. Check it
      matches how you would rate the finding.

---

## Foundations (8 modules)

### f1 Containers and Docker basics
- [ ] Mock version strings (Docker 29.x, API version, containerd, runc, nginx, Python) are plausible guesses.
- [ ] The mock has no state: `docker ps` still lists `hello` after `docker stop`/`rm`. Acceptable for a beginner
      lab, or confusing?

### f2 Images and Dockerfiles
- [x] Tested: Docker 29 `docker image ls` uses the new IMAGE / ID / DISK USAGE / CONTENT SIZE / EXTRA layout,
      and `--digests` falls back to the REPOSITORY/TAG/DIGEST table, as the mock shows.
- [ ] Image IDs use the containerd image-store (manifest digest) style.

### f3 Docker Compose
- [ ] Compose v2 progress lines (`✔ Network shop_backend Created`) match recent releases.
- [ ] Postgres 18 volume path: the lab mounts the volume at `/var/lib/postgresql` (not `/var/lib/postgresql/data`)
      for the 18 image. Confirm against the official postgres image notes.

### f4 Kubernetes concepts
- [x] Tested: current kubectl prints `pod "x" deleted from <namespace> namespace` (mock updated).
- [ ] Node and image versions (`v1.37.0`, `kindest/node:v1.37.0`) match current kind defaults.

### f5 kubectl essentials
- [ ] Forbidden messages for `exec` and `--dry-run=server` as the read-only user match real API server wording.

### f6 Local clusters with kind, and Helm
- [ ] Helm 4 statements: released November 2025, new installs use server-side apply, `apiVersion: v2` charts
      still install, new plugin system. Check against helm.sh.
- [ ] podinfo chart version, NOTES text and `helm show values` are close approximations, shortened.
- [ ] The mock keeps one "before/after" switch, so `helm list` after `helm upgrade` still shows revision 1.

### f7 The platform tools in the labs
- [ ] Gatekeeper constraints, Flux and Argo CD objects and registry repositories in the mock are invented for the
      tour (they are not the course's real scenario objects). The `health-check` Goat pod being privileged is
      confirmed in `lab/k8s-goat/manifests/health-check.yaml`.

### f8 The security tools in the labs
- [ ] **Falco is not installed by `setup.sh`.** The lesson says the lab simulates a cluster with Falco; check that
      is clear enough.
- [ ] trivy table and CVE IDs/fixed versions (body-parser, cross-spawn, path-to-regexp, express, cookie), the
      kubescape v3 table, cosign messages and the Falco alert format are from memory.
- [ ] cosign against `localhost:5000` over plain HTTP without an extra flag.
- [ ] kube-bench check numbers (cis-2.0 profile: 1.1.12, 1.2.1, 1.3.2, 1.4.1).

---

## Docker security (8 modules)

### d1 Rootless Docker and user-namespace remapping
- [ ] Mock tracks one "fixed" switch, so outputs change as soon as `daemon.json` is written, before the restart
      (the hints tell the learner to restart). Acceptable?
- [ ] subuid range (165536) and `dockremap` IDs are invented but typical.
- [ ] Paraphrases: "some volume plugins stop working" under userns-remap (docs: drivers that don't understand UID
      mappings won't work).

### d2 Resource limits and denial of service
- [x] Tested: `docker compose up` applies `deploy.resources.limits` (memory and pids took effect).
- [x] Tested: unset limits show `Memory=0`, `NanoCpus=0`, and `PidsLimit` as `<no value>` in a Go template /
      `null` in JSON (mock corrected from `<nil>`).
- [ ] Kernel OOM log fields (`CONSTRAINT_NONE`, `global_oom`, `invoked oom-killer`) and the claim that cgroup v2
      raises a container `oom` event even on a host-wide OOM.

### d3 Published ports and the host firewall
- [ ] Docker Engine 28.0.0 (2025-02-19) blocks direct routing to container IPs and neighbour access to
      loopback-published ports; 28.2.0 adds `allow-direct-routing`; CVE-2025-54388 affects 28.2.x–28.3.2, fixed
      in 28.3.3; Engine 29 adds an experimental nftables backend with no DOCKER-USER chain. (Writer checked these
      against Docker release notes; a second look is worthwhile because the lesson relies on them.)
- [ ] iptables, ufw and `ss` output layouts on Engine 29 were not compared with a real host.
- [ ] The hardened Redis Compose snippet uses `--aclfile` but doesn't declare the matching `secrets:` entry
      (illustrative).

### d4 Docker networks and container-to-container reach
- [ ] `nc`/`getent` output and `docker network inspect` excerpts are approximations.

### d5 Reviewing a Compose file for security
- [x] Tested: the engine stores `--security-opt seccomp=unconfined` as `["seccomp=unconfined"]` (mock
      corrected). In `compose.yaml`, `seccomp:unconfined` is still valid syntax.
- [ ] Postgres `_FILE` environment support is cited to the image page but wasn't fetched.

### d6 BuildKit secrets and build-cache leaks
- [x] Tested: with BuildKit, `docker history --no-trunc` shows
      `RUN |1 NPM_TOKEN=<value> /bin/sh -c … # buildkit` and an `ARG NPM_TOKEN=<value>` row, as the lab shows.
- [ ] `docker build --check` output layout (rule names and links are from the docs; layout approximated).

### d7 Registry credentials and image trust
- [ ] Docker Content Trust retirement: `notary.docker.io` scheduled offline 8 December 2026 (docs.docker.com).
- [ ] Harbor robot account naming (`robot$release+pusher`) and scoping.
- [ ] OWASP CI/CD Top 10 IDs (CICD-SEC-6, CICD-SEC-9).

### d8 Logs, runtime detection and runtime CVEs
- [ ] runc advisories: CVE-2025-31133, -52565, -52881 (5 Nov 2025; fixed in 1.2.8, 1.3.3, 1.4.0-rc.3);
      CVE-2024-21626 (fixed in runc 1.1.12; Docker 25.0.2 / 24.0.9); CVE-2019-5736 (runc ≤ 1.0-rc6, Docker before
      18.09.2).
- [ ] Two recent advisories named by GHSA ID only: GHSA-g2c3-j8g3-7gpw (Nov 2026) and GHSA-xvf6-j2xc-68w3
      (Dec 2026). The lesson tells learners not to memorise a "safe" version. Confirm both IDs and dates.
- [x] Tested: Docker Engine 29.5 in a Colima VM runs runc 1.3.5, so 1.3.x is still common in practice.
- [ ] Falco: "Terminal shell in container" is a stable rule (Notice); "Write below etc" (Error) and
      "Launch Sensitive Mount Container" (Info) are sandbox rules; the package installs `falco-modern-bpf.service`.
- [ ] Container log file path `/var/lib/docker/containers/<id>/<id>-json.log` ("normally"; the lab finds it with
      `docker inspect -f '{{.LogPath}}'`) and that `containerd.io` ships runc on Docker-repo installs.
- [ ] ATT&CK T1053.003 for the cron write.

---

## When the review is done

1. Fix what's wrong (or open issues), and update this file.
2. Remove `"beta": true` from `foundations` and `docker` in `content/tracks.json`.
3. Run `npm run validate`, rebuild, and check the "Beta" labels are gone.
