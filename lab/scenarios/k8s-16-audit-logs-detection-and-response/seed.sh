# Sourced by setup.sh (k, say, warn, unflag come from there). Safe to re-run: every run replays the
# incident, so fresh events are in the audit log even after older ones have been rotated away.
ns=ir-ledger
k -n "$ns" delete job payroll-sync-cleanup --ignore-not-found --wait=true >/dev/null
k -n "$ns" create configmap q4-payout-batch \
  --from-literal=batch-id=Q4-2026-0193 \
  --from-literal=approver=finance-ops \
  --from-literal=release-code="$(unflag H4sIAAAAAAACA3MO9qkuyUjVTSxNySzRzclP1y1KzU3NTUotKtYtz0gs0S1PLNZNSc1JLUlNqQUAejPf9i0AAAA=)" \
  --dry-run=client -o yaml | k label --local -f - owner=training -o yaml | k apply -f - >/dev/null
k apply -f job.yaml >/dev/null
if k -n "$ns" wait --for=condition=complete job/payroll-sync-cleanup --timeout=180s >/dev/null; then
  say "k8s-16: the payroll-sync incident has been replayed (ConfigMap read and deleted)"
else
  warn "k8s-16: job payroll-sync-cleanup did not complete; check: kubectl -n $ns logs job/payroll-sync-cleanup"
fi
