# Sourced by setup.sh (k, say, warn, unflag and CLUSTER come from there). Safe to re-run.
# 1. Wait for Gatekeeper to turn the templates into constraint CRDs, then apply the constraints.
for crd in k8sadmprivileged k8sadmhostpath k8sadmhostnamespaces; do
  for _ in $(seq 1 60); do
    k get crd "$crd.constraints.gatekeeper.sh" >/dev/null 2>&1 && break
    sleep 2
  done
done
k apply -f constraints.yaml >/dev/null
# 2. Plant the flag on the node, readable only by root there. It is not stored in any Kubernetes object:
#    the honest way to read it is a pod that escapes to the node.
unflag H4sIAAAAAAACA3MO9qlOzNNNrUjNLSjRzUvMTS0uSExO1c0s1gUK5xek5umm5OcX1QIAzBg2nigAAAA= \
  | docker exec -i "$CLUSTER-control-plane" sh -c 'umask 077 && mkdir -p /var/lib/adm-lab && cat > /var/lib/adm-lab/flag'
