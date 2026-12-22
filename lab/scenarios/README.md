# Lab scenarios

One folder per module that needs seeded resources, named after the module slug:

- `kustomization.yaml` (required): what `setup.sh` applies with `kubectl apply -k`. Use namespaces with
  the module's own prefix, labelled `owner: training`.
- `seed.sh` (optional): runs after the apply, for steps YAML can't do (for example pushing a Git repo
  into Gitea). It is sourced by `setup.sh`, so it can use `k` (kubectl with the lab kubeconfig) and
  `say`/`warn`. It must be safe to re-run.

Flags are stored gzip+base64 so they don't show up by accident when reading the files. This repository
still contains every lab answer, as Kubernetes Goat's does: learners who want the challenge should not
read this folder.
