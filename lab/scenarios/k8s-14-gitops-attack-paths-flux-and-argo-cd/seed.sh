# shellcheck shell=bash
# Sourced by setup.sh from this folder after `kubectl apply -k` (provides k, say, warn, unflag,
# GITEA_ADMIN, GITEA_PASS). Safe to re-run: it also resets the lab to its vulnerable starting state.
#
# Gitea (in-cluster): org gitops-fleet, private repos team-web (Flux) and platform-addons (Argo CD).
#   gitops-dev / gitops-dev-pass  write access to team-web only, no cluster access (the learner)
#   gitops-bot / gitops-bot-pass  read access to both repos (used by Flux and Argo CD)

gops_org=gitops-fleet
gops_x() { k -n platform exec deploy/gitea -- "$@"; }
# gops_api METHOD PATH JSON  -> prints the HTTP status code
gops_api() {
  gops_x curl -s -o /dev/null -w '%{http_code}' -u "$GITEA_ADMIN:$GITEA_PASS" \
    -H 'Content-Type: application/json' -X "$1" "http://localhost:3000/api/v1$2" -d "$3"
}
# gops_push REPO DIR MESSAGE: replace main with one commit holding DIR (fixed dates, so the same
# content always gives the same commit and a re-run changes nothing unless a learner pushed).
gops_push() {
  COPYFILE_DISABLE=1 tar --format ustar -C "$2" -cf - . | k -n platform exec -i deploy/gitea -- sh -c '
    set -e; d=$(mktemp -d); cd "$d"; tar -xf -
    git init -q -b main; git add -A
    GIT_AUTHOR_DATE=2026-01-05T09:00:00Z GIT_COMMITTER_DATE=2026-01-05T09:00:00Z \
      git -c user.name="Platform Team" -c user.email=platform@lab.invalid commit -q -m "$3"
    git push -q -f "http://$1@localhost:3000/'"$gops_org"'/$2.git" main
    cd /; rm -rf "$d"' sh "$GITEA_ADMIN:$GITEA_PASS" "$1" "$3"
}

gops_users="$(gops_x gitea admin user list 2>/dev/null | awk '{print $2}')"
for gops_u in gitops-dev gitops-bot; do
  if printf '%s\n' "$gops_users" | grep -qx "$gops_u"; then
    gops_x gitea admin user change-password --username "$gops_u" --password "$gops_u-pass" \
      --must-change-password=false >/dev/null
  else
    gops_x gitea admin user create --username "$gops_u" --password "$gops_u-pass" \
      --email "$gops_u@lab.invalid" --must-change-password=false >/dev/null
  fi
done

gops_api POST /orgs '{"username":"'"$gops_org"'","visibility":"private"}' >/dev/null
for gops_r in team-web platform-addons; do
  gops_api POST "/orgs/$gops_org/repos" '{"name":"'"$gops_r"'","private":true,"default_branch":"main"}' >/dev/null
  gops_api PUT "/repos/$gops_org/$gops_r/collaborators/gitops-bot" '{"permission":"read"}' >/dev/null
  gops_api DELETE "/repos/$gops_org/$gops_r/branch_protections/main" '{}' >/dev/null
done
gops_api PUT "/repos/$gops_org/team-web/collaborators/gitops-dev" '{"permission":"write"}' >/dev/null
gops_api DELETE "/repos/$gops_org/platform-addons/collaborators/gitops-dev" '{}' >/dev/null

# Undo the lab's fix steps before resetting Git, so Flux can prune whatever a learner committed.
k -n gitops-team patch kustomization team-web --type=json \
  -p '[{"op":"remove","path":"/spec/serviceAccountName"}]' >/dev/null 2>&1 || true
k -n argocd delete application gitops-probe --ignore-not-found >/dev/null
k -n argocd delete appproject gitops-team --ignore-not-found >/dev/null

gops_push team-web "$PWD/repos/team-web" "team-web: initial manifests" || warn "could not push team-web to Gitea"
gops_push platform-addons "$PWD/repos/platform-addons" "platform-addons: cluster defaults" \
  || warn "could not push platform-addons to Gitea"
k -n gitops-vault delete job gitops-proof --ignore-not-found >/dev/null

# The flag: a key in a namespace no tenant identity is meant to reach.
k -n gitops-vault create secret generic release-signing \
  --from-literal=token="$(unflag H4sIAAAAAAACA3MO9qlOzyzRLS/KLEnVzSzWTc4pLS5JLdJNTMnNzKsFAA9Jw6QfAAAA)" \
  --dry-run=client -o yaml | k apply -f - >/dev/null
k -n gitops-vault label secret release-signing owner=training --overwrite >/dev/null

# Both controllers may have tried before the repos existed: ask them to look again now.
k -n argocd annotate application gitops-platform-addons argocd.argoproj.io/refresh=hard --overwrite >/dev/null
k -n gitops-team annotate gitrepository team-web reconcile.fluxcd.io/requestedAt="$(date +%s)" --overwrite >/dev/null
say "k8s-14: Flux syncs gitops-fleet/team-web within about a minute (log in to Gitea as gitops-dev / gitops-dev-pass)"
