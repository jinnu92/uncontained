# Step 2 note: this lab needs a small Kubernetes cluster with a NetworkPolicy-enforcing CNI, not a single
# container. The real engine will run it inside a disposable kind/k3s cluster; this image is the client pod.
FROM alpine:3.20
RUN apk add --no-cache netcat-openbsd curl
CMD ["sleep", "infinity"]
