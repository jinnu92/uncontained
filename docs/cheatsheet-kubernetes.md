# Kubernetes assessment cheat sheet

A command reference to use alongside the Kubernetes track, in track order. The tag after each entry, such as `[k8s-04]`, is the module folder that teaches it. In the app the numbers are one higher: k8s-00 is Module 01, k8s-04 is Module 05.

**Only run these against clusters you are authorised to assess. Check `kubectl config current-context` before every session.**

Placeholders: `<ns>` namespace, `<pod>`, `<deploy>` Deployment, `<sa>` ServiceAccount, `<id>` a user or `system:serviceaccount:<ns>:<sa>`, `<node-ip>`, `<image>`, `<api>` the API server URL.

> **Record names, not values.** Some commands below can print credential values. On a real engagement, write down the Secret's name and key, where you found it and who can read it. Do not decode, copy or keep values. Those commands are marked ⚠.

## 1. Scoping and your own identity

```bash
kubectl config current-context                 # Which cluster kubectl will act on. Stop if it isn't the agreed one. [k8s-00]
kubectl --kubeconfig <file> auth whoami        # The identity you are testing as. Put it at the top of your evidence log. [k8s-00]
kubectl --kubeconfig <file> auth can-i --list -n <ns>    # Everything this identity may do in a namespace. [k8s-00]
kubectl --kubeconfig <file> auth can-i get secrets -A    # For a read-only auditor this should be "no". [k8s-00]
kubectl -n <ns> create token <sa> --duration=4h          # A short-lived token. The API refuses anything under 10 minutes. [k8s-00]
chmod 600 <file>                               # Keep each client kubeconfig in its own file, readable only by you. [k8s-00]
```

Whatever the identity cannot see (Secret values, inside containers, logs) goes into the report as a **limitation**.

## 2. Reconnaissance

```bash
kubectl get nodes -o wide                      # Nodes, internal IPs, OS image, kernel and runtime versions. [k8s-01]
kubectl get namespaces --show-labels           # Sort them into system, application and unexpected. [k8s-01]
kubectl get pods -A -o wide                    # Everything that runs. READY 2/2 means a sidecar. [k8s-01]
kubectl get deployments,jobs,cronjobs -A       # Jobs often carry powerful credentials and get little review. [k8s-01]
kubectl get services -A                        # NodePort and LoadBalancer are the ways in from outside. [k8s-01]
kubectl port-forward --address 127.0.0.1 svc/<svc> <local>:<port>   # Reach a service locally. Never bind 0.0.0.0. [k8s-01]
```

## 3. Pod security settings

```bash
kubectl -n <ns> get pod <pod> -o yaml | less   # Read one whole pod spec: hostPID, hostIPC, volumes, securityContext. [k8s-02]
kubectl explain pod.spec.hostPID               # Built-in documentation for any field. [k8s-02]
kubectl get pods -A -o custom-columns='NAMESPACE:.metadata.namespace,POD:.metadata.name,PRIVILEGED:.spec.containers[*].securityContext.privileged,HOST_PID:.spec.hostPID,HOST_NET:.spec.hostNetwork,RUN_AS_USER:.spec.containers[*].securityContext.runAsUser'
                                               # Risky settings across every pod. <none> means not set, so the default applies. [k8s-02]
kubectl -n <ns> exec deploy/<deploy> -- id     # The user a container really runs as (often root when the YAML says nothing). [k8s-02]
kubectl label --dry-run=server --overwrite ns <ns> pod-security.kubernetes.io/enforce=restricted
                                               # Warnings list every pod that would fail "restricted". Changes nothing. [k8s-02]
```

## 4. Admission control and policy

```bash
kubectl get validatingwebhookconfigurations,mutatingwebhookconfigurations -o custom-columns='NAME:.metadata.name,WEBHOOKS:.webhooks[*].name,FAILURE:.webhooks[*].failurePolicy,TIMEOUT:.webhooks[*].timeoutSeconds'
                                               # failurePolicy Ignore = fail open when the engine is down or slow. [k8s-03]
kubectl get constrainttemplates                # Gatekeeper policy logic that is installed. [k8s-03]
kubectl get constraints -o custom-columns='KIND:.kind,NAME:.metadata.name,ACTION:.spec.enforcementAction,NAMESPACES:.spec.match.namespaces,EXCLUDED:.spec.match.excludedNamespaces'
                                               # deny / warn / dryrun, and which namespaces are left out. [k8s-03]
kubectl get ns -L pod-security.kubernetes.io/enforce,pod-security.kubernetes.io/warn
                                               # Namespaces with no label get the cluster default (usually privileged). [k8s-03]
kubectl -n <ns> run priv-test --image=<image> --privileged --restart=Never --dry-run=server -o name -- sleep 1
                                               # Would a privileged pod be admitted here? Nothing is stored. Repeat per namespace. [k8s-03]
kubectl auth can-i create pods -n <exempt-ns> --as=<id>  # Who can deploy into an exempt namespace decides the severity. [k8s-03]
kubectl get clusterpolicies,imagevalidatingpolicies      # Kyverno policies. [k8s-09]
kubectl get clusterimagepolicies               # Sigstore policy-controller policies. [k8s-09]
kubectl get providers.externaldata.gatekeeper.sh         # Gatekeeper external data providers (for example Ratify). [k8s-09]
```

## 5. RBAC

```bash
kubectl get clusterrolebindings -o wide | grep -E 'NAME|cluster-admin'   # Who holds cluster-admin. Ask about every non-system row. [k8s-04]
kubectl get clusterrolebindings,rolebindings -A -o wide  # Subjects next to roles: one map of who holds what. [k8s-05]
kubectl -n <ns> get role <role> -o yaml        # Read the rules. resources: ["*"] includes Secrets. [k8s-04]
kubectl auth can-i --list -n <ns> --as=<id>    # Everything one identity may do (--as needs impersonation rights). [k8s-04]
kubectl auth can-i get secrets -n <ns> --as=<id>         # Prove one permission, and where it stops. [k8s-04]
kubectl get pods -A -o custom-columns='NAMESPACE:.metadata.namespace,POD:.metadata.name,SA:.spec.serviceAccountName'
                                               # Which pods use which ServiceAccount: is a powerful identity reachable? [k8s-04]
```

Escalation checks, one per risky grant [k8s-05]:

```bash
kubectl auth can-i create pods -n <ns> --as=<id>                       # = act as any ServiceAccount in <ns>
kubectl auth can-i create pods/exec -n <ns> --as=<id>                  # shell in other people's pods
kubectl auth can-i escalate clusterroles --as=<id>                     # add permissions you don't hold
kubectl auth can-i bind clusterroles/admin -n <ns> --as=<id>           # bind a role you don't hold
kubectl auth can-i impersonate serviceaccounts -n <ns> --as=<id>       # act as another identity
kubectl auth can-i create serviceaccounts/token -n <ns> --as=<id>      # mint tokens without a pod
kubectl auth can-i get nodes/proxy --as=<id>                           # exec in every pod on a node, outside the audit log
kubectl auth can-i update certificatesigningrequests/approval --as=<id>  # issue client certificates with any name
kubectl auth can-i patch namespaces/<ns> --as=<id>                     # relabel to a weaker Pod Security level
kubectl auth can-i update mutatingwebhookconfigurations --as=<id>      # change every object sent to the API
kubectl auth can-i create persistentvolumes --as=<id>                  # hostPath volume = node filesystem
kubectl auth can-i list secrets -n <ns> --as=<id>                      # list returns values, not just names
```

## 6. Secrets

```bash
kubectl get secrets -A                         # Names and types only. Usually all you need. [k8s-06]
kubectl -n <ns> get secret <name> -o yaml | grep -A1 last-applied   # ⚠ A second copy of the value in an annotation. [k8s-06]
kubectl -n <ns> exec deploy/<deploy> -- env | grep -iE 'key|vault|pass|token'   # ⚠ Credentials in environment variables. [k8s-06]
curl -s http://127.0.0.1:<port>/.git/config    # An exposed .git folder (through a port-forward): the repository can be downloaded. [k8s-06]
docker history --no-trunc <image>              # Build steps. A file added then deleted is still in an earlier layer. [k8s-06]
docker save <image> | tar -x -C <dir>          # ⚠ Unpack the layers to look for that file. [k8s-06]
```

## 7. Control plane, kubelet and etcd

```bash
grep -E -- '--(anonymous-auth|authorization-mode|enable-admission-plugins|audit-log-path|encryption-provider-config|profiling)' /etc/kubernetes/manifests/kube-apiserver.yaml
                                               # On a control-plane node. A missing flag means its default. [k8s-07]
ps -ef | grep kube-apiserver                   # Same flags from the process list. [k8s-07]
curl -sk <api>/version                         # 200 with no credentials is normal (public-info-viewer). [k8s-07]
curl -sk <api>/api/v1/namespaces/kube-system/secrets | grep -E '"message"|"code"'
                                               # 403 = anonymous auth on, RBAC said no. 401 = anonymous auth off. [k8s-07]
kubectl get clusterrolebindings,rolebindings -A -o custom-columns='KIND:.kind,NAMESPACE:.metadata.namespace,NAME:.metadata.name,ROLE:.roleRef.name,SUBJECTS:.subjects[*].name' | grep -E '^KIND|system:(unauthenticated|anonymous)'
                                               # Bindings to anonymous users. Explain every row that isn't a default. [k8s-07]
grep -A11 '^authentication:' /var/lib/kubelet/config.yaml     # On a node: anonymous off, authorization mode Webhook? [k8s-07]
curl -sk -w "\nHTTP %{http_code}\n" https://<node-ip>:10250/pods    # From a pod: 401 = kubelet anonymous access off. [k8s-07]
curl -s --max-time 3 http://<node-ip>:10255/pods          # Read-only kubelet port. Connection refused is the good result. [k8s-07]
grep -E -- '--(client-cert-auth|listen-client-urls|cert-file|trusted-ca-file)' /etc/kubernetes/manifests/etcd.yaml
                                               # etcd requires client certificates? Which addresses does it listen on? [k8s-07]
kubectl -n kube-system exec etcd-<node> -- etcdctl --cacert /etc/kubernetes/pki/etcd/ca.crt --cert /etc/kubernetes/pki/etcd/server.crt --key /etc/kubernetes/pki/etcd/server.key get /registry/secrets/<ns>/<name> --print-value-only | hexdump -C | head -1
                                               # ⚠ "k8s" + zero byte = stored unencrypted; "k8s:enc:<provider>" = encrypted. [k8s-07]
```

Never restart or edit a client's API server. Read the manifest and report what you find.

## 8. Images and registries

```bash
kubectl get pods -A -o jsonpath='{range .items[*]}{.metadata.namespace}{"/"}{.metadata.name}{"\t"}{.status.containerStatuses[*].imageID}{"\n"}{end}'
                                               # The digest each pod really runs, not what the tag points to today. [k8s-08]
kubectl get pods -A -o jsonpath='{range .items[*]}{.metadata.namespace}{"/"}{.metadata.name}{"\t"}{.spec.containers[*].image}{"\n"}{end}' | grep -v '@sha256:'
                                               # Everything deployed by a mutable tag. [k8s-09]
curl -s http://<registry>/v2/_catalog          # Does the registry list its repositories without login? [k8s-08]
curl -s http://<registry>/v2/<repo>/manifests/<tag>       # Image config, including ENV values baked in. [k8s-08]
crane catalog <registry>; crane ls <registry>/<repo>; crane digest <registry>/<repo>:<tag>
                                               # Same questions with crane (add --insecure for plain-HTTP registries). [k8s-09]
crane config <registry>/<repo>:<tag>           # Entrypoint, labels and environment of an image. [k8s-09]
trivy image --severity CRITICAL,HIGH <image>   # Known CVEs and the version that fixes each. [k8s-08]
```

Prove registry **write** access only in a test repository the client has agreed to. Never overwrite a real tag.

## 9. From inside a pod (assume breach)

```bash
ls /var/run/secrets/kubernetes.io/serviceaccount/        # token, ca.crt, namespace = the pod's identity. [k8s-10]
SA=/var/run/secrets/kubernetes.io/serviceaccount; TOKEN=$(cat $SA/token)
curl -s --cacert $SA/ca.crt -H "Authorization: Bearer $TOKEN" https://kubernetes.default.svc/api/v1/namespaces/<ns>/secrets | grep -E '"reason"|"code"'
                                               # What the token can reach. Prove the 403 boundary too. [k8s-10]
curl -s --cacert $SA/ca.crt -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' -X POST https://kubernetes.default.svc/apis/authorization.k8s.io/v1/selfsubjectrulesreviews -d '{"apiVersion":"authorization.k8s.io/v1","kind":"SelfSubjectRulesReview","spec":{"namespace":"<ns>"}}'
                                               # Everything the token may do: can-i --list without kubectl. [k8s-10]
```

## 10. Network

```bash
kubectl get networkpolicy -A                   # Namespaces with none: every pod can reach every pod. [k8s-11]
kubectl -n <ns> exec deploy/<deploy> -- sh -c '(printf "KEYS *\r\n"; sleep 2) | curl -s -m4 telnet://<svc>.<other-ns>:6379'
                                               # Can a pod here reach an unauthenticated Redis in another namespace? [k8s-11]
```

After a default-deny NetworkPolicy is applied, rerun the same test to prove the fix (judge by the data returned, not curl's exit code).

## 11. Cloud and managed clusters

```bash
env | grep AWS_                                # IRSA or EKS Pod Identity in this pod? [k8s-12]
curl -s http://169.254.169.254/latest/meta-data/iam/security-credentials/   # IMDSv1 reachable from a pod? [k8s-12]
curl -s -m 5 -X PUT "http://169.254.169.254/latest/api/token" -H "X-aws-ec2-metadata-token-ttl-seconds: 21600"
                                               # A token back means the hop limit lets pods use IMDSv2. [k8s-12]
env -u AWS_ROLE_ARN -u AWS_WEB_IDENTITY_TOKEN_FILE aws sts get-caller-identity   # Can this pod act as the node role? [k8s-12]
kubectl get nodes -o jsonpath='{.items[*].spec.providerID}'                     # Instance IDs behind the nodes. [k8s-12]
aws ec2 describe-instances --instance-id <instance-id> --query 'Reservations[].Instances[].MetadataOptions'
                                               # HttpTokens and HttpPutResponseHopLimit for each node group. [k8s-12]
aws eks describe-cluster --name <cluster> --query 'cluster.resourcesVpcConfig'  # endpointPublicAccess and publicAccessCidrs. [k8s-12]
aws iam list-attached-role-policies --role-name <node-role>                     # What the node role may do. [k8s-12]
kubectl get resourcequota,limitrange -A        # Quotas and limits on shared namespaces. [k8s-12]
kubectl get nodes -o custom-columns=NAME:.metadata.name,TAINTS:.spec.taints     # Are sensitive workloads on separate node pools? [k8s-12]
```

## 12. Node escape checks

```bash
ps -e | grep -E 'kubelet|containerd$'          # Inside a hostPID pod you see the node's processes. [k8s-13]
ls <hostPath-mount>                            # A hostPath / mount shows the node's root filesystem. [k8s-13]
kubectl -n <ns> exec deploy/<deploy> -- ls -l <socket-path>   # A mounted containerd.sock controls every container on the node. [k8s-13]
```

Rate privileged + hostPID + hostPath `/` as node takeover. On a control-plane node, that means the whole cluster.

## 13. GitOps (Flux and Argo CD)

```bash
kubectl get clusterrolebinding -o wide | grep -E 'flux|argocd'      # The identity each controller applies with. [k8s-14]
kubectl -n flux-system get deploy kustomize-controller -o jsonpath='{.spec.template.spec.containers[0].args}'
                                               # Look for --default-service-account and --no-cross-namespace-refs. [k8s-14]
kubectl get kustomizations.kustomize.toolkit.fluxcd.io -A -o custom-columns='NAMESPACE:.metadata.namespace,NAME:.metadata.name,SERVICEACCOUNT:.spec.serviceAccountName'
                                               # A tenant object with no ServiceAccount applies as the controller. [k8s-14]
kubectl -n argocd get appproject default -o jsonpath='{.spec}'      # "*" for repos, destinations and kinds = no guard rail. [k8s-14]
kubectl -n argocd get applications -o custom-columns='NAME:.metadata.name,PROJECT:.spec.project,DEST_NS:.spec.destination.namespace'
                                               # Which Applications sit in the default project. [k8s-14]
kubectl -n argocd get secret argocd-initial-admin-secret -o jsonpath='{.metadata.creationTimestamp}'
                                               # Still there after install? Anyone who reads Secrets in argocd is admin. [k8s-14]
kubectl -n <ns> get <kind> <name> -o jsonpath='{.metadata.managedFields[*].manager}'
                                               # Evidence that a controller, not you, created an object. [k8s-14]
```

## 14. CI/CD runners

```bash
kubectl get pods -A -l job.runner.gitlab.com/pod         # GitLab job pods. [k8s-15]
kubectl get cm,secret -A | grep -i runner      # Where the runner's config.toml and tokens live. [k8s-15]
kubectl auth can-i --list -n <runner-ns> --as=system:serviceaccount:<runner-ns>:<runner-sa>   # What the runner identity may do. [k8s-15]
kubectl get pods -A -o jsonpath='{range .items[*]}{.metadata.namespace}/{.metadata.name} {.spec.containers[*].securityContext.privileged}{"\n"}{end}' | grep true
                                               # Privileged pods, for example Docker-in-Docker jobs. [k8s-15]
env | sort                                     # ⚠ Inside a job: which CI/CD variables reach a feature-branch job. [k8s-15]
ls -la /kaniko/.docker ~/.docker               # Registry credentials mounted into the job. [k8s-15]
```

## 15. Audit logs and detection

```bash
kubectl -n kube-system get pod kube-apiserver-<node> -o yaml | grep -- '--audit'
                                               # Is there a policy and a backend? Retention flags (maxage, maxbackup, maxsize). [k8s-16]
shasum -a 256 <audit-copy>.jsonl               # Hash your copy of the log before you analyse it. [k8s-16]
jq -c 'select(.user.username=="<id>") | {t: .stageTimestamp, verb, uri: .requestURI, code: .responseStatus.code, ip: .sourceIPs[0], ua: .userAgent, pod: .user.extra["authentication.kubernetes.io/pod-name"][0]}' <audit-copy>.jsonl
                                               # Who did what, from which pod IP, with which client. [k8s-16]
jq -r 'select(((.user.username // "") | startswith("system:serviceaccount:")) and ((.userAgent // "") | test("^(curl|Wget|python-requests)/"))) | [.user.username, .userAgent, .verb, .objectRef.resource, .responseStatus.code] | @tsv' <audit-copy>.jsonl | sort | uniq -c
                                               # ServiceAccounts calling the API with curl: a detection worth alerting on. [k8s-16]
crictl ps -a                                   # On the node: containers whose pod object is already gone. [k8s-16]
```

Managed clusters: ask for the provider's setting (EKS control-plane log types, GKE Data Access logs, AKS diagnostic setting with `kube-audit`).

## 16. Tools, and checking them

```bash
kubescape scan framework nsa --include-namespaces <ns1>,<ns2>       # NSA framework controls and a coverage score. [k8s-17]
trivy k8s --include-namespaces <ns1>,<ns2> --disable-node-collector --scanners misconfig,secret --report summary
                                               # Misconfigurations and secrets per workload (--report all for detail). [k8s-17]
kubectl apply -f <kube-bench-job.yaml>; kubectl logs job/kube-bench  # CIS checks on a node. Note which profile it used. [k8s-07, k8s-17]
```

Scanners don't find application bugs (SSRF, command injection), exposed `.git`, secrets in deleted image layers or images that aren't deployed. Triage every FAIL and WARN before it goes into a report.
