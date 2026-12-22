# Security model of the app itself

| Piece | Protection |
|---|---|
| Web app (`web`) | Listens on **127.0.0.1:3000 only**. Runs as a non-root user (1000) on a read-only filesystem, with no package manager (npm, npx, corepack) in the image, with all Linux capabilities dropped and `no-new-privileges`. Has memory, CPU and pid limits. **No Docker socket.** Lessons are baked into the image (`content/`); the optional dev override mounts them read-only. |
| Lab API | Accepts same-origin JSON requests only. Every input is validated: slug pattern, UUID session ids, length limits. Flags are stored only as SHA-256 hashes and compared in constant time. |
| Lesson content | MDX is compiled with JavaScript expressions blocked (`blockJS`), so contributed content can use only the listed components. |
| Lab engine (`lab-engine`, step 2) | A separate Docker-in-Docker daemon, reachable only over TLS on an internal network, with no published ports. It is opt-in: `docker compose --profile labs up -d`. |
| npm | `ignore-scripts=true`: package install scripts never run. Exact versions are pinned in the lockfile. |

**Docker-in-Docker is not a boundary for escape labs.** It must run privileged, so a lab container that escapes
lands in it and can reach the Docker VM underneath as root. That is why modules marked
`"isolation": "sandboxed"` (for example module 1, the privileged-container escape) must only ever run under a
sandboxing runtime (gVisor, Sysbox) or in a dedicated VM. The step 2 engine has to refuse them on plain DinD.
