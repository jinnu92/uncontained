# Sourced by setup.sh (provides k, unflag, say, warn). Safe to re-run.
# Creates the flag Secret in esc-vault and removes anything left over from a previous attempt,
# so the next learner starts from the vulnerable state.

k -n esc-vault create secret generic payments-signing-key \
  --from-literal=api-key="$(unflag H4sIAAAAAAACA3MO9qlOLkpNLEnVLchPKdbNSS0p1q3ML9VNyi8qyi/XTcyr1C1OLSrLTE7VTUxOzi/NK6kFAKhspL00AAAA)" \
  --dry-run=client -o yaml | k label --local -f - owner=training -o yaml | k apply -f - >/dev/null

# Leftovers from the lab steps (the borrowed pod and the ci-bot demo binding).
k -n esc-ops delete pod borrow-sa --ignore-not-found --wait=false >/dev/null
k -n esc-dev delete rolebinding ci-bot-admin --ignore-not-found >/dev/null
k -n esc-ops rollout status deploy/nightly-backup --timeout=120s >/dev/null || warn "nightly-backup is not ready yet"
