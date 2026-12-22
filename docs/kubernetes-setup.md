# Kubernetes track: practice cluster setup

Prerequisites and the quick start are in the [README](../README.md#kubernetes-track-one-command-practice-cluster).

## Options

```bash
./setup.sh                      # everything below + the app (safe to re-run; 15–25 minutes the first time)
./setup.sh --no-app             # the practice cluster only
./setup.sh --scenario <slug>    # re-seed one module's lab (folder name in lab/scenarios)
./setup.sh --status             # what's running
./setup.sh --teardown           # stop the app, optionally delete the cluster
```

## What setup.sh does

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

## Why it is only for your own laptop

kind runs the cluster as a privileged container in your Docker VM, so Goat's escape lessons reach that VM.
That is acceptable on a personal laptop and never on a shared server.

## Behind a TLS-inspecting proxy

If `npm ci` fails during `docker compose build` with certificate errors, put your company's root CA as a `.pem` file
in `certs/`. That folder is gitignored, and the build trusts any `.pem` in it. For example, on macOS:

```bash
security find-certificate -a -c "<Your proxy CA name>" -p /Library/Keychains/System.keychain > certs/corporate-root-ca.pem
```
