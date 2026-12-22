# shellcheck shell=bash
# Capstone seed, sourced by setup.sh (it provides k, say, warn, unflag and CLUSTER). Safe to re-run.
#  1. Builds acme/payments-api:latest inside the cluster (alpine root filesystem + crane, no internet
#     needed) and pushes it to the unauthenticated lab registry.
#  2. Deploys payments-api from that registry.
#  3. Writes the node-level log shipper credentials file (the final flag) onto each kind node. The flag is
#     never stored in a Kubernetes object, so it is reached only through the node.
NS=acme-payments
REF=registry.platform.svc.cluster.local:5000/acme/payments-api:latest
NODE_ARCH="$(k get nodes -o jsonpath='{.items[0].status.nodeInfo.architecture}')"

say "acme: building acme/payments-api:latest ($NODE_ARCH) and pushing it to the lab registry"
k -n "$NS" delete pod acme-image-build --ignore-not-found --wait=true >/dev/null
k apply -f - >/dev/null <<YAML
apiVersion: v1
kind: Pod
metadata: { name: acme-image-build, namespace: $NS, labels: { owner: training } }
spec:
  restartPolicy: Never
  automountServiceAccountToken: false
  volumes: [{ name: work, emptyDir: {} }]
  initContainers:
    - name: rootfs
      image: docker.io/library/alpine:3.23
      imagePullPolicy: IfNotPresent
      command: ["/bin/sh", "-c"]
      args:
        - |
          set -e
          mkdir -p /stage/app /stage/proc /stage/sys /stage/dev
          cp -a /bin /etc /lib /sbin /usr /var /root /home /media /mnt /opt /run /srv /tmp /stage/
          cat > /stage/app/server.sh <<'SH'
          #!/bin/sh
          # payments-api stub: answers every request with a health document.
          while true; do
            printf 'HTTP/1.1 200 OK\r\nContent-Type: application/json\r\nConnection: close\r\n\r\n{"service":"payments-api","status":"ok"}\n' | nc -l -p 8080 >/dev/null 2>&1
          done
          SH
          chmod 755 /stage/app/server.sh
          tar -C /stage -cf /work/rootfs.tar .
      volumeMounts: [{ name: work, mountPath: /work }]
    - name: push
      image: gcr.io/go-containerregistry/crane:v0.22.1
      imagePullPolicy: IfNotPresent
      args: ["append", "-f", "/work/rootfs.tar", "-t", "$REF", "--insecure"]
      volumeMounts: [{ name: work, mountPath: /work }]
  containers:
    - name: configure
      image: gcr.io/go-containerregistry/crane:v0.22.1
      imagePullPolicy: IfNotPresent
      args: ["mutate", "$REF", "--insecure", "--set-platform", "linux/$NODE_ARCH",
             "--entrypoint", "/bin/sh", "--cmd", "/app/server.sh", "-w", "/app",
             "-e", "APP_NAME=payments-api", "-l", "org.opencontainers.image.title=payments-api", "-t", "$REF"]
YAML
if k -n "$NS" wait --for=jsonpath='{.status.phase}'=Succeeded pod/acme-image-build --timeout=240s >/dev/null; then
  k -n "$NS" delete pod acme-image-build --wait=false >/dev/null
else
  warn "acme: image build failed; see: kubectl -n $NS logs acme-image-build --all-containers"
fi

say "acme: deploying payments-api"
k apply -f ./payments-api.yaml >/dev/null
k -n "$NS" rollout status deploy/payments-api --timeout=180s >/dev/null || warn "acme: payments-api is not ready yet"
k -n "$NS" rollout status ds/node-log-shipper --timeout=180s >/dev/null || warn "acme: node-log-shipper is not ready yet"

# Node-level credentials file read by the log shipper (gzip+base64 below; see lab/scenarios/README.md).
CREDS="# acme node-log-shipper: credentials for the central log store
endpoint=https://logs.acme.example:9200
username=shipper
api_key=$(unflag H4sIAAAAAAACA3MO9qkuKc/XLc5NzMnRzc0sLknMTi3WzU1MSdXNz0vVzcsHMkBi+WWpRbUAQ0Ss9C4AAAA=)"
for node in $(kind get nodes --name "$CLUSTER"); do
  printf '%s\n' "$CREDS" | docker exec -i "$node" sh -c \
    'umask 077 && mkdir -p /etc/acme/shipper && cat > /etc/acme/shipper/credentials' \
    || warn "acme: could not write the shipper credentials on $node"
done
unset CREDS
