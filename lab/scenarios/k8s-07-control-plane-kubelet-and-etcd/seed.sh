# Sourced by setup.sh (k, unflag come from there). Safe to re-run.
k -n cp-legacy create configmap legacy-status-page \
  --from-literal=status_url=http://status.legacy.internal \
  --from-literal=support_token="$(unflag H4sIAAAAAAACA3MO9qlOzMvPq8zNLy3WTU7M0y1KTUzRzUlNT0yu1E3Oz0vLTK8FAAXLhgYlAAAA)" \
  --dry-run=client -o yaml | k apply --server-side --field-manager=seclab-seed -f - >/dev/null
