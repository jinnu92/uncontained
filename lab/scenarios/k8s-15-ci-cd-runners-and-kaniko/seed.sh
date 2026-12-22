# Sourced by setup.sh (k, say, warn and unflag come from there). Safe to re-run.
# Gitea plays two roles here:
#   ci-webapp/frontend  public Git repo that the kaniko-build.yaml job builds
#   ci-release          private org whose container registry stands in for a Harbor "release" project;
#                       the robot user ci-robot can push and pull there
# The release image ci-release/payments-api:1.4.2 has a production .env baked in (the flag).

CI_ROBOT_PASS=ci-robot-lab-secret-4t7q   # lab credential, also in runner.yaml
CI_GADMIN="${GITEA_ADMIN:-lab-admin}:${GITEA_PASS:-lab-admin-pass}"

# ci_api METHOD PATH [JSON]: call the Gitea API from inside the Gitea pod; prints the body, then the HTTP code.
ci_api() {
  k -n platform exec deploy/gitea -- curl -s -w '\n%{http_code}' -u "$CI_GADMIN" -X "$1" \
    -H 'Content-Type: application/json' "http://localhost:3000/api/v1$2" ${3:+-d "$3"}
}
ci_code() { ci_api "$@" | tail -1; }

ci_seed() {
  local code id
  k -n ci-runners delete pod kaniko-build ci-seed-release --ignore-not-found >/dev/null
  k -n ci-runners delete secret ci-seed-key --ignore-not-found >/dev/null

  # Robot user with a known password (Harbor would show a robot secret once; here it is fixed).
  if k -n platform exec deploy/gitea -- gitea admin user list | grep -q ' ci-robot '; then
    k -n platform exec deploy/gitea -- gitea admin user change-password --username ci-robot \
      --password "$CI_ROBOT_PASS" --must-change-password=false >/dev/null
  else
    k -n platform exec deploy/gitea -- gitea admin user create --username ci-robot --password "$CI_ROBOT_PASS" \
      --email ci-robot@lab.invalid --must-change-password=false >/dev/null
  fi

  # Public project the normal kaniko build clones.
  code=$(ci_code POST /orgs '{"username":"ci-webapp","visibility":"public"}')
  [[ "$code" == 201 || "$code" == 422 ]] || { warn "ci-webapp org: HTTP $code"; return 1; }
  code=$(ci_code POST /orgs/ci-webapp/repos '{"name":"frontend","auto_init":true,"default_branch":"main"}')
  [[ "$code" == 201 || "$code" == 409 ]] || { warn "ci-webapp/frontend repo: HTTP $code"; return 1; }
  local f b64
  for f in Dockerfile index.html; do
    case "$f" in
      Dockerfile) b64=$(printf 'FROM scratch\nCOPY index.html /srv/index.html\nLABEL org.opencontainers.image.title="webapp-frontend"\n' | base64 | tr -d '\n') ;;
      index.html) b64=$(printf '<h1>Webapp frontend</h1>\n' | base64 | tr -d '\n') ;;
    esac
    code=$(ci_code POST "/repos/ci-webapp/frontend/contents/$f" "{\"content\":\"$b64\",\"message\":\"Add $f\"}")
    [[ "$code" == 201 || "$code" == 422 ]] || { warn "frontend/$f: HTTP $code"; return 1; }
  done

  # Private release org; the robot is in a team that can write packages.
  code=$(ci_code POST /orgs '{"username":"ci-release","visibility":"private"}')
  [[ "$code" == 201 || "$code" == 422 ]] || { warn "ci-release org: HTTP $code"; return 1; }
  id=$(ci_api GET /orgs/ci-release/teams | sed -n 's/.*"id":\([0-9]*\),"name":"release-pushers".*/\1/p' | head -1)
  if [[ -z "$id" ]]; then
    id=$(ci_api POST /orgs/ci-release/teams \
      '{"name":"release-pushers","permission":"write","includes_all_repositories":true,"units_map":{"repo.code":"read","repo.packages":"write"}}' \
      | sed -n 's/^{"id":\([0-9]*\),.*/\1/p')
  fi
  [[ -n "$id" ]] || { warn "release-pushers team not created"; return 1; }
  code=$(ci_code PUT "/teams/$id/members/ci-robot")
  [[ "$code" == 204 ]] || { warn "add ci-robot to team: HTTP $code"; return 1; }

  # Build and push the private release image with the robot credential, then remove the build pod.
  # The key goes in a short-lived Secret, never in the Pod spec: the audit policy logs Pod create
  # bodies (level Request) but Secrets only at Metadata, so the plaintext never reaches the audit log.
  k -n ci-runners create secret generic ci-seed-key \
    --from-literal=KEY="$(unflag H4sIAAAAAAACA3MO9qnOz0vVLcpPyi/RLcnPTs3TTcsv0k0tSy2q1C0qzctLLdLNyk+qBQBSiknHKQAAAA==)" >/dev/null
  k apply -f - >/dev/null <<YAML
apiVersion: v1
kind: Pod
metadata: { name: ci-seed-release, namespace: ci-runners }
spec:
  restartPolicy: Never
  automountServiceAccountToken: false
  containers:
    - name: kaniko
      image: gcr.io/kaniko-project/executor:v1.24.0-debug
      imagePullPolicy: IfNotPresent
      command: ["/busybox/sh", "-c"]
      args:
        - |
          mkdir -p /kaniko/buildcontext && cd /kaniko/buildcontext
          printf 'FROM scratch\nCOPY prod.env /app/config/prod.env\nLABEL org.opencontainers.image.title=payments-api org.opencontainers.image.version=1.4.2\n' > Dockerfile
          printf '# payments-api production settings, release 1.4.2\nDB_HOST=payments-db.prod.internal\nDB_USER=payments\nPAYMENTS_API_KEY=%s\n' "\$KEY" > prod.env
          /kaniko/executor --context dir:///kaniko/buildcontext --insecure \\
            --destination gitea.platform.svc.cluster.local:3000/ci-release/payments-api:1.4.2
      env:
        - name: KEY
          valueFrom: { secretKeyRef: { name: ci-seed-key, key: KEY } }
      volumeMounts:
        - { name: docker-config, mountPath: /kaniko/.docker, readOnly: true }
  volumes:
    - name: docker-config
      secret:
        secretName: ci-registry-robot
        items: [{ key: .dockerconfigjson, path: config.json }]
YAML
  if ! k -n ci-runners wait --for=jsonpath='{.status.phase}'=Succeeded pod/ci-seed-release --timeout=240s >/dev/null; then
    warn "release image push failed:"; k -n ci-runners logs ci-seed-release --tail=5 >&2 || true
    k -n ci-runners delete pod ci-seed-release --ignore-not-found >/dev/null
    k -n ci-runners delete secret ci-seed-key --ignore-not-found >/dev/null; return 1
  fi
  k -n ci-runners delete pod ci-seed-release --ignore-not-found >/dev/null
  k -n ci-runners delete secret ci-seed-key --ignore-not-found >/dev/null

  # Remove the evidence tag a previous learner pushed, so the next one starts clean.
  ci_code DELETE /packages/ci-release/container/payments-api/1.4.2-pentest >/dev/null || true
  k -n ci-runners rollout status deploy/runner --timeout=120s >/dev/null || warn "runner pod not ready yet"
  say "ci-runners ready: robot user, ci-webapp/frontend repo and private ci-release/payments-api:1.4.2"
}

ci_seed
