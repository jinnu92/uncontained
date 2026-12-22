# Sourced by setup.sh (provides k, unflag, say, warn). Safe to re-run: every run pushes a clean
# reg/storefront:latest again and restores the Deployment, so a poisoned image from a previous attempt is gone.

k -n reg-shop create secret generic storefront-licence \
  --from-literal=licence="$(unflag H4sIAAAAAAACA3MO9qkuSUwv1s3NL0vVTclMTy0uKdZNydfNyy+pBQBFL3MxHQAAAA==)" \
  --dry-run=client -o yaml | k label --local -f - owner=training -o yaml | k apply -f - >/dev/null

k -n reg-ci rollout status deploy/ci-runner --timeout=120s >/dev/null || warn "ci-runner is not ready yet"
k -n reg-ci delete job storefront-build --ignore-not-found --wait=true >/dev/null
reg_arch="$(k get nodes -o jsonpath='{.items[0].status.nodeInfo.architecture}')"
sed "s#__ARCH__#${reg_arch:-amd64}#" build-job.yaml | k apply -f - >/dev/null
if k -n reg-ci wait --for=condition=complete job/storefront-build --timeout=180s >/dev/null; then
  k -n reg-shop rollout restart deploy/storefront >/dev/null
  k -n reg-shop rollout status deploy/storefront --timeout=120s >/dev/null || warn "storefront is not ready yet"
else
  warn "storefront-build did not finish: kubectl -n reg-ci logs job/storefront-build --all-containers"
fi
