# Installing Uncontained

Pick your operating system, follow its steps once, then go back to the
[README quick start](../README.md#quick-start-container-track).

- **Container track** (7 modules): needs only **git** and **Docker with Compose**.
- **Kubernetes track** (20 modules): also needs **kind**, **kubectl**, **helm** and **jq**, plus a bigger Docker
  allowance (6 CPU, 12 GB memory, about 80 GB of disk).

At the end of every section there is a **check** to run. If each command prints a version, you're ready.

> Clone the project into a folder under your **home folder** (for example `~/container-security-lab`).
> Docker on macOS and Windows can only see folders it shares, and your home folder is shared by default.

---

## macOS (Intel or Apple Silicon)

Tested on macOS with Colima. You need [Homebrew](https://brew.sh).

1. Install the tools:

   ```bash
   brew install git colima docker docker-compose kind kubectl helm jq
   ```

2. Let `docker compose` find the Compose plugin (Homebrew prints this hint too):

   ```bash
   mkdir -p ~/.docker/cli-plugins
   ln -sfn "$(brew --prefix)/opt/docker-compose/bin/docker-compose" ~/.docker/cli-plugins/docker-compose
   ```

3. Start Docker. The container track is fine with the defaults; the Kubernetes track needs more room:

   ```bash
   colima start                                   # container track only
   colima start --cpu 6 --memory 12 --disk 80     # Kubernetes track (or: colima stop, then this)
   ```

   Colima doesn't start by itself after a reboot: run `colima start` again.

**Check:**

```bash
docker version --format '{{.Server.Version}}' && docker compose version && kind version && kubectl version --client && helm version --short && jq --version
```

Docker Desktop also works, but some Kubernetes lessons give `colima` commands for tuning the Docker VM;
with Docker Desktop, skip those or use its Settings instead.

---

## Linux (Ubuntu, Debian, Fedora and others)

1. **Docker Engine and the Compose plugin.** Follow Docker's guide for your distribution:
   <https://docs.docker.com/engine/install/>. Then let your user run Docker without `sudo`, and log out and back
   in (or reboot) so it takes effect:

   ```bash
   sudo usermod -aG docker "$USER"
   ```

2. **git and jq** (Ubuntu/Debian; on Fedora use `sudo dnf install git jq`):

   ```bash
   sudo apt update && sudo apt install -y git jq curl
   ```

3. **kubectl** (from the official Kubernetes release site):

   ```bash
   ARCH=$(uname -m | sed 's/x86_64/amd64/;s/aarch64/arm64/')
   curl -fsSLO "https://dl.k8s.io/release/$(curl -fsSL https://dl.k8s.io/release/stable.txt)/bin/linux/$ARCH/kubectl"
   sudo install -m 0755 kubectl /usr/local/bin/kubectl && rm kubectl
   ```

4. **kind** (check <https://kind.sigs.k8s.io/docs/user/quick-start/#installation> for the latest version):

   ```bash
   ARCH=$(uname -m | sed 's/x86_64/amd64/;s/aarch64/arm64/')
   curl -fsSLo kind "https://kind.sigs.k8s.io/dl/v0.33.0/kind-linux-$ARCH"
   sudo install -m 0755 kind /usr/local/bin/kind && rm kind
   ```

5. **helm**: use your package manager or the official instructions at <https://helm.sh/docs/intro/install/>
   (for example `sudo snap install helm --classic` on Ubuntu).

6. **Kubernetes track only: raise the file-watch limits.** kind clusters need more inotify watches than most
   distributions allow by default ([kind known issues](https://kind.sigs.k8s.io/docs/user/known-issues/)):

   ```bash
   sudo sysctl -w fs.inotify.max_user_watches=524288 fs.inotify.max_user_instances=512
   printf 'fs.inotify.max_user_watches=524288\nfs.inotify.max_user_instances=512\n' | sudo tee /etc/sysctl.d/99-kind.conf
   ```

   The second line keeps the setting after a reboot. In lessons that give a `colima ssh -- sudo sysctl ...`
   command, run the `sudo sysctl ...` part directly on your machine instead.

**Check:**

```bash
docker version --format '{{.Server.Version}}' && docker compose version && kind version && kubectl version --client && helm version --short && jq --version
```

Then open <http://127.0.0.1:3000> in your browser where the README says `open` (or run `xdg-open http://127.0.0.1:3000`).

---

## Windows 10 or 11 (with WSL2)

Everything runs inside **WSL2**, a real Linux environment built into Windows. You use an Ubuntu terminal for
every command and your normal Windows browser for the app.

1. **Install WSL2 with Ubuntu.** Open **PowerShell as Administrator** and run:

   ```powershell
   wsl --install -d Ubuntu
   ```

   Restart when asked, then open **Ubuntu** from the Start menu and create your Linux user and password.

2. **Install Docker**, one of these two ways:
   - **Docker Desktop** (simplest): install it from <https://docs.docker.com/desktop/setup/install/windows-install/>,
     choose the **WSL 2 backend**, then in *Settings → Resources → WSL integration* turn on **Ubuntu**. For the
     Kubernetes track, give Docker enough memory in *Settings → Resources* (12 GB or more).
   - **Docker Engine inside WSL** (no Docker Desktop): in the Ubuntu terminal, follow the **Linux** steps above
     for Docker Engine.

3. **In the Ubuntu terminal**, install the other tools: follow **Linux** steps 2–6 above (git and jq, kubectl,
   kind, helm, and the file-watch limits for the Kubernetes track).

4. **Clone inside WSL, not on `C:`.** Work in your Linux home folder, so file sharing is fast and the scripts
   keep their Linux line endings:

   ```bash
   cd ~
   git clone https://github.com/jinnu92/container-security-lab.git
   cd container-security-lab
   ```

   Don't clone with Git for Windows into `C:\...` and run it from `/mnt/c/...`: it is slow, and the shell
   scripts may break.

5. Start the app from the Ubuntu terminal as in the README, then open **<http://localhost:3000>** in your Windows
   browser (Edge, Chrome or Firefox). WSL2 forwards `localhost` to Windows automatically.

**Check** (in the Ubuntu terminal):

```bash
docker version --format '{{.Server.Version}}' && docker compose version && kind version && kubectl version --client && helm version --short && jq --version
```

Only want the container track? Docker Desktop alone is enough: `docker compose up -d --build` also works from
PowerShell in the cloned folder. The Kubernetes track's `setup.sh` needs WSL2.

---

## Extra tools for a few Kubernetes modules

Three Kubernetes modules run scanners on your own machine. Install them before those modules (or when a step
says `command not found`). In WSL2, use the Linux commands.

| Tool | Used in | macOS | Linux / WSL2 |
|---|---|---|---|
| **trivy** (image and cluster scanner) | k8s-08, k8s-17 | `brew install trivy` | official script or packages: <https://trivy.dev/latest/getting-started/installation/> |
| **kubescape** (posture scanner) | k8s-17 | `brew install kubescape` | `curl -s https://raw.githubusercontent.com/kubescape/kubescape/master/install.sh \| /bin/bash` |
| **crane** (registry tool) | k8s-09 | `brew install crane` | a release from <https://github.com/google/go-containerregistry/releases> (`crane` in the archive) |

The Foundations track and the container track need none of these: their labs run in the app's simulated terminal.

---

## Common problems

| Problem | Fix |
|---|---|
| `permission denied while trying to connect to the Docker daemon socket` (Linux/WSL) | You aren't in the `docker` group yet: run `sudo usermod -aG docker "$USER"`, then log out and back in. |
| `Cannot connect to the Docker daemon` | Docker isn't running: `colima start` (macOS), `sudo systemctl start docker` (Linux), or start Docker Desktop (Windows). |
| `docker: 'compose' is not a docker command` | The Compose plugin is missing: macOS step 2, or install `docker-compose-plugin` on Linux. |
| `setup.sh` says Docker can't see this folder | Clone under your home folder (macOS with Colima), or share the folder in Docker Desktop's *Settings → Resources → File sharing*. |
| `bad interpreter: /bin/bash^M` (Windows) | The repo was cloned with Windows line endings. Delete it and clone again **inside WSL** (step 4). |
| `Too many open files` while creating the kind cluster (Linux/WSL) | Raise the file-watch limits (Linux step 6). |
| Port 3000 already in use | Another app uses it. Stop that app, or change `127.0.0.1:3000:3000` in `docker-compose.yml` to e.g. `127.0.0.1:3100:3000` and open port 3100. |
| `npm ci` fails with certificate errors during the build (company network) | See [Behind a TLS-inspecting proxy](kubernetes-setup.md#behind-a-tls-inspecting-proxy). |
