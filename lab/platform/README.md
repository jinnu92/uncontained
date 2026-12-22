# Shared lab platform

`platform.yaml` runs two deliberately simple services in the `platform` namespace:

- **registry** (`registry:3.1.5`): no authentication, plain HTTP. Pods use
  `registry.platform.svc.cluster.local:5000`; the node pulls the same images as `localhost:5000/<name>`.
- **gitea** (`gitea/gitea:28.5.0-rootless`): Git server. `setup.sh` creates the admin user
  `lab-admin` with password `lab-admin-pass` (a lab credential, not a secret). Open it with
  `kubectl -n platform port-forward --address 127.0.0.1 svc/gitea 3001:3000`.
