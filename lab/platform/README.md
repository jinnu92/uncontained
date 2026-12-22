# Shared lab platform

`platform.yaml` runs two deliberately simple services in the `platform` namespace:

- **registry** (`registry:3.1.5`): no authentication, plain HTTP. Pods use
  `registry.platform.svc.cluster.local:5000`; the node pulls the same images as `localhost:5000/<name>`.
- **gitea** (`gitea/gitea:28.5.0-rootless`): Git server. `setup.sh` creates the admin user
  `lab-admin` with password `lab-admin-pass` (a lab credential, not a secret). Open it with
  `kubectl -n platform port-forward --address 127.0.0.1 svc/gitea 3001:3000`.

## Lab accounts

These are fixed practice credentials for your own local cluster only. They are not secrets, but the
lessons still have you type them at a hidden prompt instead of putting them in commands.

| Account | Password | Created by | Used in |
|---|---|---|---|
| `lab-admin` (Gitea admin) | `lab-admin-pass` | `setup.sh` | k8s-14 |
| `gitops-dev` (Gitea, write access to `gitops-fleet/team-web`) | `gitops-dev-pass` | `lab/scenarios/k8s-14-…/seed.sh` | k8s-14 |
