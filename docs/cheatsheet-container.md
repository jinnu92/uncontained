# Container security cheat sheet

A one-page command reference to keep next to you after the container track (modules 1 to 7).

**Only run these commands on systems you are authorised to test.** Prefer the read-only checks; agree anything that changes a system in the rules of engagement first.

Placeholders: `<image>`, `<container>`, `<pid>`, `<host>`, `<ns>`, `<pod>`. Swap in your own values.

## Am I in a privileged container?

Run these from a shell inside the container.

| Command | What it tells you | Module |
|---|---|---|
| `grep CapEff /proc/self/status` | Effective capabilities. `000001ffffffffff` = every capability (treat as privileged) | 1 |
| `capsh --decode=<mask>` | Turns a capability mask into names. `00000000a80425fb` = Docker's default set | 1, 3 |
| `ls /dev` / `lsblk` | Host disks (`sda`, `vda`, `nvme0n1`) visible means host devices are exposed | 1 |
| `mount \| grep -E ' / \|docker.sock'` | Is the host's root or the Docker socket mounted in? | 1 |
| `grep Seccomp /proc/1/status` | `2` = a syscall filter is on, `0` = seccomp is off | 3 |
| `cat /proc/1/attr/current` | The AppArmor/SELinux profile, or `unconfined` | 3 |

## Inspect running containers

Run these on the Docker host.

```bash
docker ps
docker inspect --format '{{.Name}} privileged={{.HostConfig.Privileged}} pid={{.HostConfig.PidMode}}' $(docker ps -q)
docker inspect --format '{{.Name}} {{range .Mounts}}{{.Source}}->{{.Destination}} {{end}}' $(docker ps -q)
docker inspect --format '{{.HostConfig.CapAdd}} {{.HostConfig.SecurityOpt}}' <container>
docker exec <container> grep -E 'CapEff|Seccomp' /proc/1/status
docker logs <container>
```

- Line 2: privileged containers and host PID namespaces (Module 1)
- Line 3: host paths mounted into each container. Look for `/`, `/etc` and `docker.sock` (Module 1)
- Line 4: extra capabilities, and `seccomp=unconfined` / `apparmor=unconfined` (Module 3)
- Line 5: what the container's main process can actually use (Module 3)
- Line 6: why a hardened container will not start, for example `Operation not permitted` (Module 3)

## Images and layers

| Command | What it tells you | Module |
|---|---|---|
| `docker images` | Which images and tags are on the host | 2, 4 |
| `docker history --no-trunc <image>` | Every build step: `COPY` then `rm` of secrets, `ARG`/`ENV` values | 2, 4 |
| `docker inspect --format '{{.Config.User}}' <image>` | Empty = the container runs as root | 2 |
| `docker save -o img.tar <image>` then `tar -xf img.tar -C img` | Unpacks the layers so you can search files that were "deleted" later | 2 |
| `tar -tf <layer>` / `tar -xOf <layer> <path>` | Lists a layer's files / prints one file from it | 2 |
| `trivy image <image>` | Known CVEs, plus secrets found in any layer | 2, 4 |

Fix: multi-stage build onto a distroless or minimal base, a fixed non-root `USER`, base images pinned by digest, a `.dockerignore`, and no secrets at build time (Module 2).

## Capabilities, seccomp and AppArmor

```bash
docker run -d --name web \
  --cap-drop ALL \
  --cap-add NET_BIND_SERVICE \
  --security-opt no-new-privileges:true \
  <image>
```

- Start from no capabilities, run the app, read its error, and add back only what it proves it needs (Module 3)
- Never use `--privileged`, `--cap-add SYS_ADMIN`, `seccomp=unconfined` or `apparmor=unconfined` for an app (Module 3)
- Kubernetes equivalent: `runAsNonRoot: true`, `allowPrivilegeEscalation: false`, `readOnlyRootFilesystem: true`, `seccompProfile: {type: RuntimeDefault}`, `capabilities: {drop: ["ALL"]}` (Module 3)

## Secrets and supply chain

| Command | What it tells you | Module |
|---|---|---|
| `docker inspect --format '{{json .Config.Env}}' <image>` | Secrets baked into `ENV` | 4 |
| `... \| sed -E 's/(KEY\|PASSWORD)=[^"]*/\1=****/g'` | The same output with secret values masked, ready for your notes | 7 |
| `docker inspect --format '{{index .RepoDigests 0}}' <image>` | The image digest (`@sha256:...`), which a tag cannot move | 4, 7 |
| `cosign verify --key cosign.pub <image>` | Was the image signed by the trusted pipeline? | 4 |
| `syft <image> -o table` | SBOM: every package and version inside the image | 4 |
| `kubectl get pods -A -o jsonpath='{..image}' \| tr ' ' '\n' \| sort -u` | Which images the cluster runs, by tag or by digest | 4 |

Any secret ever found in an image, repository or log is exposed: rotate it. Deleting it is not enough (Modules 2, 4).

## Network and runtime (Kubernetes)

| Command | What it tells you | Module |
|---|---|---|
| `kubectl get pods -A` | What runs where | 5 |
| `kubectl get networkpolicy -A` | `No resources found` = a flat network where every pod reaches every pod | 5 |
| `kubectl get ns --show-labels` | Namespace labels that `namespaceSelector` rules match on | 5 |
| `kubectl -n <ns> exec <pod> -- nc -zv -w 3 <service> <port>` | Can this pod reach that service? Re-run it after the fix | 5 |
| `kubectl apply -f <policy>.yaml` | Applies a default-deny plus allow policy (change: agree it first) | 5 |
| `kubectl -n falco logs ds/falco --tail 5` | Recent runtime alerts. Would anyone have noticed your tests? | 5 |

If a correct policy does not block traffic, check that the CNI plugin enforces NetworkPolicy (Module 5).

## Docker host and daemon

On the host, read-only, as any user:

| Command | What it tells you | Module |
|---|---|---|
| `ps -ef \| grep dockerd` | dockerd's real command line: any `-H tcp://...`, `--tlsverify`? | 6 |
| `ss -lnt` | Is 2375 or 2376 listening, and on which address? | 6 |
| `systemctl cat docker` | The unit plus drop-ins in `docker.service.d`, where TCP listeners are usually added | 6 |
| `cat /etc/docker/daemon.json` | TLS, `userns-remap`, `no-new-privileges`, `live-restore`, `log-opts`, insecure registries | 6 |
| `ls -l /var/run/docker.sock` | Expect `srw-rw---- root docker` | 6 |
| `getent group docker` | Every member is root-equivalent on the host | 6 |
| `docker info` | Security Options (`userns`, `rootless`) and a warning if the API is on TCP without TLS | 6 |
| `auditctl -l` | Are there auditd rules for Docker's files and binaries? | 6 |

From another host on the network (proof of impact, least invasive first):

```bash
curl -s http://<host>:2375/_ping      # OK = unauthenticated API (changes nothing)
docker -H tcp://<host>:2375 version   # read-only evidence
docker -H tcp://<host>:2375 info      # read-only evidence
```

Starting a container through the API (for example with `-v /:/host`) changes the host: do it only if the rules of engagement allow it (Module 6).

Triage docker-bench-security output into a few findings rated by attacker impact, and quote the CIS Docker Benchmark 1.9.1 recommendation title, not the scanner's 1.6.0 ID (Modules 6, 7).

## Writing it up

- One problem per finding: title (problem + asset), severity with one sentence of reasoning, affected asset by digest or IP, evidence, impact, fix, mapping (Module 7)
- Evidence: one read-only command, trimmed output, date/time and where you ran it from, secrets masked (Module 7)
- Map to OWASP Kubernetes Top 10 2025 and CIS Docker Benchmark 1.9.1; add an attack-chain note when findings combine (Module 7)
