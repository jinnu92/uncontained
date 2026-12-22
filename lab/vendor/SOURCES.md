# Vendored install manifests

Each file is the unmodified upstream install manifest for a pinned release. `setup.sh` checks `SHA256SUMS`
before applying any of them. At apply time it only changes `imagePullPolicy: Always` to `IfNotPresent`,
so the preloaded images are used.

| File | Source | Upstream checksum |
|---|---|---|
| gatekeeper/v3.24.0/gatekeeper.yaml | https://raw.githubusercontent.com/open-policy-agent/gatekeeper/v3.24.0/deploy/gatekeeper.yaml (Apache-2.0) | none published for the manifest; pinned to the release tag |
| flux/v2.10.2/install.yaml | https://github.com/fluxcd/flux2/releases/download/v2.10.2/install.yaml (Apache-2.0) | matches `flux_2.10.2_checksums.txt` from the release |
| argo-cd/v3.6.7/install.yaml | https://raw.githubusercontent.com/argoproj/argo-cd/v3.6.7/manifests/install.yaml (Apache-2.0) | none published for the manifest; pinned to the release tag |

To upgrade: download the new release's file, compare with the release checksum where one exists, update
`SHA256SUMS`, and re-test every module that uses the tool.
