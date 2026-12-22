#!/usr/bin/env bash
# One-command setup: practice Kubernetes cluster (kind, with audit logging) + Kubernetes Goat v2.3.0 +
# Gatekeeper, Flux, Argo CD, an in-cluster registry and Git server + per-module lab scenarios + the app.
#
#   ./setup.sh            set everything up (safe to re-run)
#   ./setup.sh --no-app   set up the cluster and Goat only
#   ./setup.sh --status   show what is running
#   ./setup.sh --teardown delete the cluster and stop the app
#   ./setup.sh --scenario <slug>   (re)seed one module's lab scenario from lab/scenarios/<slug>
#   SECLAB_RECREATE=yes ./setup.sh   recreate an older cluster without asking (it lacks audit logging)
#
# Safety:
#   * Kubernetes Goat is deliberately vulnerable. Run it on your own laptop only, never a shared server.
#   * kind runs the cluster as a privileged container in your Docker VM, so Goat's escape lessons reach
#     that VM. That is expected for local training.
#   * Every kubectl/helm call uses .lab/kubeconfig-local and stops unless the context is kind-seclab.
#     Your own ~/.kube/config is never read.
#   * Never run Goat's access-kubernetes-goat.sh (it listens on 0.0.0.0). Use port-forward on 127.0.0.1.
set -euo pipefail

CLUSTER=seclab
CONTEXT=kind-seclab
# lab/k8s-goat/ holds Kubernetes Goat v2.3.0 (commit aa72b617, MIT licence) manifests, patched to use
# preloaded images (imagePullPolicy: IfNotPresent) and, for system-monitor and hunger-check, `sleep infinity`
# because their web-terminal binary is amd64-only. Lessons use `kubectl exec` instead.
GOAT_IMAGES=(batch-check build-code cache-store health-check hidden-in-layers home hunger-check
             info-app internal-api metadata-db poor-registry system-monitor)
# Images used directly by lab steps (kubectl run / Jobs). Images named in lab/vendor, lab/platform and
# lab/scenarios YAML, and in lab/scenarios/*/images.txt, are found automatically.
TOOL_IMAGES=(docker.io/aquasec/kube-bench:v0.17.0 docker.io/curlimages/curl:8.17.0 docker.io/library/alpine:3.23
             gcr.io/go-containerregistry/crane:v0.22.1 gcr.io/kaniko-project/executor:v1.24.0-debug)
GITEA_ADMIN=lab-admin
GITEA_PASS=lab-admin-pass   # lab credential for the in-cluster Git server, not a secret

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
LAB="$ROOT/.lab"
KCFG="$LAB/kubeconfig-local"
GOAT_DIR="$ROOT/lab/k8s-goat"

c_ok=$'\033[32m'; c_warn=$'\033[33m'; c_err=$'\033[31m'; c_dim=$'\033[2m'; c_off=$'\033[0m'
say()  { printf '%s==>%s %s\n' "$c_ok" "$c_off" "$*"; }
warn() { printf '%s!!%s  %s\n' "$c_warn" "$c_off" "$*"; }
die()  { printf '%sxx%s  %s\n' "$c_err" "$c_off" "$*" >&2; exit 1; }

export KUBECONFIG="$KCFG"
k() { kubectl --kubeconfig "$KCFG" "$@"; }

gate() {
  local ctx
  ctx="$(kubectl --kubeconfig "$KCFG" config current-context 2>/dev/null || true)"
  [[ "$ctx" == "$CONTEXT" ]] || die "kubectl context is '${ctx:-none}', expected $CONTEXT. Stopping."
}

preflight() {
  local missing=()
  for t in docker kind kubectl helm git; do command -v "$t" >/dev/null || missing+=("$t"); done
  command -v jq >/dev/null || warn "jq is not installed. The audit-log lesson needs it (macOS: brew install jq; Linux/WSL: sudo apt install jq)."
  if ((${#missing[@]})); then
    die "Missing tools: ${missing[*]}
     Install them, then re-run ./setup.sh. Step-by-step instructions for macOS, Linux and Windows (WSL2)
     are in docs/install.md. For example, on macOS:  brew install ${missing[*]/docker/docker colima}"
  fi
  docker info >/dev/null 2>&1 || die "Docker is not running or you can't reach it.
     macOS: colima start --cpu 6 --memory 12 --disk 80
     Linux: sudo systemctl start docker, and add yourself to the docker group (see docs/install.md)
     Windows: start Docker Desktop with WSL integration on, or the Docker service inside WSL2"
}

arch() {
  case "$(docker info -f '{{.Architecture}}')" in
    aarch64|arm64) echo arm64 ;;
    *) echo amd64 ;;
  esac
}

has_audit() { docker exec "$CLUSTER-control-plane" test -f /etc/kubernetes/audit/audit-policy.yaml 2>/dev/null; }

cluster() {
  mkdir -p "$LAB"
  if kind get clusters 2>/dev/null | grep -qx "$CLUSTER" && ! has_audit; then
    warn "Cluster '$CLUSTER' was created before audit logging was added. The audit-logs module needs it recreated."
    warn "Recreating deletes everything in the practice cluster (Goat and lab work) and sets it up again."
    local ans="${SECLAB_RECREATE:-}"
    [[ -n "$ans" ]] || read -r -p "Delete and recreate '$CLUSTER' now? [y/N] " ans || true
    [[ "$ans" == [yY]* ]] || die "Not recreated. Re-run when ready (or set SECLAB_RECREATE=yes)."
    kind delete cluster --name "$CLUSTER"
  fi
  if kind get clusters 2>/dev/null | grep -qx "$CLUSTER"; then
    say "Reusing existing kind cluster '$CLUSTER'"
    kind export kubeconfig --name "$CLUSTER" --kubeconfig "$KCFG" >/dev/null
  else
    # kind mounts lab/kind/audit from this folder into the node. Docker must be able to see the folder:
    # Colima shares only your home folder by default, Docker Desktop only the folders in its settings.
    docker run --rm -v "$ROOT/lab/kind/audit:/a:ro" docker.io/library/alpine:3.23 test -f /a/audit-policy.yaml 2>/dev/null \
      || die "Docker can't see this folder ($ROOT), so the cluster's audit policy can't be mounted.
     Move the project under your home folder (macOS with Colima), or share this folder with Docker
     (Docker Desktop: Settings > Resources > File sharing), then re-run ./setup.sh."
    say "Creating kind cluster '$CLUSTER' with audit logging (one node, a few minutes the first time)"
    sed "s#__AUDIT_DIR__#$ROOT/lab/kind/audit#" "$ROOT/lab/kind/cluster.yaml.tmpl" >"$LAB/kind-cluster.yaml"
    kind create cluster --name "$CLUSTER" --config "$LAB/kind-cluster.yaml" --kubeconfig "$KCFG" --wait 180s
  fi
  chmod 600 "$KCFG"
  gate
  say "Context check passed: $CONTEXT"
}

# Full name as containerd stores it: nginx:1 -> docker.io/library/nginx:1, a/b:1 -> docker.io/a/b:1
full_name() {
  local i="$1"
  [[ "${i%%/*}" == *[.:]* && "$i" == */* ]] || { [[ "$i" == */* ]] || i="library/$i"; i="docker.io/$i"; }
  echo "$i"
}
node_has_image() {
  docker exec "$CLUSTER-control-plane" ctr -n k8s.io images ls -q 2>/dev/null | grep -qxF "$(full_name "$1")"
}

# Every image named in the lab YAML (except images the labs build and push themselves to localhost:5000).
discover_images() {
  { grep -rhoE '^[[:space:]-]*image:[[:space:]]*["'"'"']?[^"'"'"'[:space:]]+' "$ROOT/lab/vendor" "$ROOT/lab/platform" "$ROOT/lab/scenarios" 2>/dev/null \
      | sed -E 's/^[[:space:]-]*image:[[:space:]]*["'"'"']?//'
    cat "$ROOT"/lab/scenarios/*/images.txt 2>/dev/null | sed 's/#.*//'
  } | awk 'NF' | grep -vE '^(localhost|127\.0\.0\.1)[:/]|^registry\.platform' | sort -u
}

# Images are pulled by your Docker (which trusts your company's TLS proxy, if any) and copied into the
# kind node, so the node itself never has to reach the internet.
load_images() {
  local a; a="$(arch)"
  local tmp; tmp="$(mktemp -d)"
  local all=() name img
  for name in "${GOAT_IMAGES[@]}"; do all+=("madhuakula/k8s-goat-$name:latest"); done
  all+=("${TOOL_IMAGES[@]}")
  while read -r img; do all+=("$img"); done < <(discover_images)
  for img in "${all[@]}"; do
    if node_has_image "$img"; then printf '%s   %s already loaded%s\n' "$c_dim" "$img" "$c_off"; continue; fi
    say "Loading $img ($a)"
    docker pull -q --platform "linux/$a" "$img" >/dev/null
    if ! docker save --platform "linux/$a" -o "$tmp/i.tar" "$img" 2>"$tmp/err"; then
      if grep -q "multiple manifests" "$tmp/err"; then
        # Some Goat images list the same platform twice; rebuild a single-platform copy.
        printf 'FROM %s\nLABEL lab.rebuilt="single-platform"\n' "$img" \
          | DOCKER_BUILDKIT=0 docker build -q --platform "linux/$a" -t "$img" - >/dev/null 2>"$tmp/build.err" \
          || { cat "$tmp/build.err" >&2; rm -rf "$tmp"; die "Could not rebuild $img"; }
        docker save --platform "linux/$a" -o "$tmp/i.tar" "$img"
      else
        cat "$tmp/err" >&2; rm -rf "$tmp"; die "Could not export $img"
      fi
    fi
    kind load image-archive "$tmp/i.tar" --name "$CLUSTER" >/dev/null
    rm -f "$tmp/i.tar"
  done
  rm -rf "$tmp"
}

# Vendored upstream install manifests: checksum first, then apply with pull policy IfNotPresent.
apply_vendor() {
  local f="$ROOT/lab/vendor/$1"; shift
  k apply --server-side --force-conflicts "$@" -f <(sed 's/imagePullPolicy: Always/imagePullPolicy: IfNotPresent/' "$f") >/dev/null
}

deploy_platform() {
  gate
  say "Checking vendored install manifests"
  local sumcmd="sha256sum"; command -v sha256sum >/dev/null || sumcmd="shasum -a 256"   # Linux / macOS
  (cd "$ROOT/lab/vendor" && $sumcmd -c SHA256SUMS >/dev/null) || die "lab/vendor checksum mismatch: refusing to apply."
  say "Installing Gatekeeper, Flux and Argo CD (pinned releases)"
  apply_vendor gatekeeper/v3.24.0/gatekeeper.yaml
  # Gatekeeper's webhook checks every new namespace and fails closed until its pods are up.
  k -n gatekeeper-system rollout status deploy --timeout=300s >/dev/null || die "Gatekeeper did not start"
  apply_vendor flux/v2.10.2/install.yaml
  k create namespace argocd --dry-run=client -o yaml | k apply -f - >/dev/null
  apply_vendor argo-cd/v3.6.7/install.yaml -n argocd
  say "Starting the shared lab registry and Git server"
  k apply -f "$ROOT/lab/platform/platform.yaml" >/dev/null
  local ns
  for ns in gatekeeper-system flux-system argocd platform; do
    k -n "$ns" rollout status deploy --timeout=300s >/dev/null || warn "Some deployments in $ns are not ready yet"
  done
  if ! k -n platform exec deploy/gitea -- gitea admin user list 2>/dev/null | grep -q " $GITEA_ADMIN "; then
    k -n platform exec deploy/gitea -- gitea admin user create --admin --username "$GITEA_ADMIN" \
      --password "$GITEA_PASS" --email lab-admin@lab.invalid --must-change-password=false >/dev/null
  fi
}

# Decode a flag stored as gzip+base64 (keeps answers from being read by accident in the repo).
unflag() { printf '%s' "$1" | base64 -d | gunzip; }

deploy_scenarios() {
  gate
  local d only="${1:-}"
  for d in "$ROOT"/lab/scenarios/*/; do
    [[ -f "$d/kustomization.yaml" ]] || continue
    [[ -z "$only" || "$(basename "$d")" == "$only" ]] || continue
    say "Seeding scenario $(basename "$d")"
    k apply -k "$d" >/dev/null 2>"$LAB/apply.err" || warn "$(basename "$d"): $(head -1 "$LAB/apply.err")"
    # shellcheck disable=SC1091
    if [[ -f "$d/seed.sh" ]]; then (cd "$d" && source ./seed.sh) || warn "$(basename "$d")/seed.sh failed"; fi
  done
}

deploy_goat() {
  gate
  say "Deploying the Goat scenarios"
  for ns in big-monolith secure-middleware; do
    k create namespace "$ns" --dry-run=client -o yaml | k label --local -f - owner=training -o yaml | k apply -f - >/dev/null
  done
  local f
  for f in "$GOAT_DIR"/manifests/*.yaml; do
    # Errors on single objects (for example a policy engine refusing a Namespace) are reported, not fatal;
    # the pod check below decides whether the lab is usable.
    k apply -f "$f" >/dev/null 2>"$LAB/apply.err" || warn "$(basename "$f"): $(head -1 "$LAB/apply.err")"
  done
  helm --kubeconfig "$KCFG" upgrade --install metadata-db "$GOAT_DIR/metadata-db" \
    --set image.pullPolicy=IfNotPresent --wait --timeout 3m >/dev/null
  say "Waiting for the Goat pods"
  k wait --for=condition=Ready pod --all -n default --timeout=300s >/dev/null
  k wait --for=condition=Ready pod --all -n big-monolith --timeout=300s >/dev/null
  k wait --for=condition=Ready pod --all -n secure-middleware --timeout=300s >/dev/null
  say "Kubernetes Goat is running"
}

start_app() {
  say "Starting the training app (docker compose)"
  (cd "$ROOT" && docker compose up -d --build web)
  say "Open http://127.0.0.1:3000"
}

status() {
  gate
  k get nodes
  k get pods -A --no-headers | awk '{printf "  %-20s %-45s %s\n", $1, $2, $4}'
  (cd "$ROOT" && docker compose ps)
}

teardown() {
  say "Stopping the app"
  (cd "$ROOT" && docker compose down) || true
  if kind get clusters 2>/dev/null | grep -qx "$CLUSTER"; then
    read -r -p "Delete kind cluster '$CLUSTER' and everything in it? [y/N] " ans
    [[ "$ans" == [yY] ]] && kind delete cluster --name "$CLUSTER" && rm -f "$KCFG"
  fi
}

main() {
  case "${1:-}" in
    --status) status; exit ;;
    --teardown) teardown; exit ;;
    --scenario)
      [[ "${2:-}" =~ ^[a-z0-9][a-z0-9-]{0,63}$ && -d "$ROOT/lab/scenarios/${2:-}" ]] || die "Usage: ./setup.sh --scenario <slug> (a folder in lab/scenarios)"
      preflight; kind export kubeconfig --name "$CLUSTER" --kubeconfig "$KCFG" >/dev/null; chmod 600 "$KCFG"
      load_images; deploy_scenarios "$2"; exit ;;
    ""|--no-app) ;;
    *) die "Unknown option '$1'. Use --no-app, --status or --teardown." ;;
  esac
  preflight
  cluster
  load_images
  deploy_platform
  deploy_goat
  deploy_scenarios
  [[ "${1:-}" == "--no-app" ]] || start_app
  cat <<EOF

${c_ok}Ready.${c_off} In every terminal you use for the lessons, run from this folder:

  export KUBECONFIG="\$PWD/.lab/kubeconfig-local"
  kubectl config current-context      # must print $CONTEXT

${c_warn}Never run access-kubernetes-goat.sh.${c_off} Open lab apps with:
  kubectl port-forward --address 127.0.0.1 <pod-or-svc> <local>:<remote>
EOF
}

main "$@"
