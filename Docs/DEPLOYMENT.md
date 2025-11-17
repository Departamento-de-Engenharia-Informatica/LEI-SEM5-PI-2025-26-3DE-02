# Deployment guide — WebApi (Docker + GitHub Actions)

This document explains how to deploy the `WebApi` module to a reproducible Debian environment using Docker and GitHub Actions. It assumes the target Debian VM is inside a private network accessible via VPN.

Overview
- CI builds and runs tests, then builds a Docker image and pushes it to GitHub Container Registry (GHCR).
- A deployment job runs on a self-hosted runner hosted inside the private network (the Debian VM) and executes `Backend/ci/deploy.sh`.
- Test results and deployment logs are archived as GitHub Actions artifacts for traceability.

Requirements on the Debian VM
- Linux Debian-based OS
- Docker and docker-compose installed
- A user account to run a GitHub Actions self-hosted runner (recommended) OR a service to accept remote deploy triggers
- Minimum ports: outbound HTTPS (to pull images) and the application port (5182) inbound if clients connect

Secrets and repository settings
- Create a Personal Access Token (PAT) with `write:packages`, `read:packages`, and `repo` scopes and store it as repository secret `GHCR_PAT`.
- The workflow also attempts to use `GITHUB_TOKEN` for GHCR; using `GHCR_PAT` is more reliable for package push/pull by runners.

Self-hosted runner setup (recommended)
1. On the Debian VM, follow GitHub docs to create a self-hosted runner for this repository.
   - In your repo -> Settings -> Actions -> Runners -> New self-hosted runner. Choose Linux (x64).
2. Download, configure and run the runner service as described in the UI. Use labels `self-hosted` and `linux` so the workflow picks it.
3. Ensure the runner user can use Docker (add to `docker` group or run runner as root if you accept the risk).

Install Docker on Debian (example):
```bash
sudo apt update
sudo apt install -y ca-certificates curl gnupg lsb-release
curl -fsSL https://download.docker.com/linux/debian/gpg | sudo gpg --dearmor -o /usr/share/keyrings/docker-archive-keyring.gpg
echo "deb [arch=$(dpkg --print-architecture) signed-by=/usr/share/keyrings/docker-archive-keyring.gpg] https://download.docker.com/linux/debian $(lsb_release -cs) stable" \
  | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null
sudo apt update
sudo apt install -y docker-ce docker-ce-cli containerd.io
sudo usermod -aG docker $USER
newgrp docker
```

How the workflow works
- `build-and-test` (runs on GitHub-hosted runner): restores, runs tests (`dotnet test`), uploads `TestResults` as artifact, builds Docker image and pushes to `ghcr.io/${{ github.repository_owner }}/webapi:${{ sha }}`.
- `deploy` (runs on self-hosted runner in your private network): downloads image info, pulls the image, runs `Backend/ci/deploy.sh` (this script pulls the image, stops existing container, starts a new container, and archives logs under `/opt/port-management/deployments`). Finally, the workflow uploads the deployments directory as an artifact.
 - `build-and-test` (runs on GitHub-hosted runner): restores, runs tests (`dotnet test`), uploads `TestResults` as artifact, builds Docker images and pushes to `ghcr.io/${{ github.repository_owner }}/webapi:${{ sha }}` and `ghcr.io/${{ github.repository_owner }}/scheduling:${{ sha }}`.
 - `deploy` (runs on self-hosted runner in your private network): downloads image info, pulls the images, runs `Backend/ci/deploy.sh` for each service (this script pulls each image, stops existing containers, starts new containers, and archives logs under `/opt/port-management/deployments`). Finally, the workflow uploads the deployments directory as an artifact.

Scheduling
- The workflow includes a nightly schedule (`0 2 * * *` UTC). To change it, edit `.github/workflows/deploy-webapi.yml` `schedule.cron` value or create a repository-level automation as you prefer. If you require dynamic schedule changes without editing the workflow file, consider triggering via the GitHub API (`workflow_dispatch`) from an external scheduler.

VPN / Private Network notes
- Because the VM is in a private network only reachable by VPN, the easiest approach is to install the GitHub Actions self-hosted runner on that VM (or a machine in the same network). That way the `deploy` job runs where the network access exists and no extra VPN automation is required.
- If you cannot install a runner on the VM, alternatives:
  - Use a bastion/jump host that *is* reachable and can SSH into the VM, then have the workflow SSH and run `deploy.sh` remotely (requires SSH key management and is more complex).
  - Push the image to GHCR and pull it from the VM manually or via an OS-level cron script.

Traceability and artifacts
- Test results are saved as workflow artifacts named `test-results`.
- Deployment logs and archived logs are stored under `/opt/port-management/deployments` on the VM and uploaded as the `deployment-logs` workflow artifact after deployment.

Frontend configuration (development)
- The frontend reads the backend base URL from `VITE_API_BASE_URL`. By default the frontend uses `http://localhost:5000/api`.
- When running the backend via `docker-compose` included in the repository the `webapi` service is published to `http://localhost:5182`, and the `scheduling` service to `http://localhost:5183`.
- To make the frontend call the containerized backend in development, set a `.env.local` file in the `frontend` folder with:
```env
VITE_API_BASE_URL=http://localhost:5182/api
```

Frontend configuration (production/static)
- If you build the frontend into static files and serve them from `WebApi/wwwroot`, ensure `AppUrls:FrontendUrl` inside `WebApi` is set to the real public URL (used for CORS and auth redirects).

Manual deploy (for testing)
1. Build and push image locally:
```bash
docker build -t ghcr.io/<OWNER>/webapi:local ./Backend/WebApi
docker login ghcr.io
docker push ghcr.io/<OWNER>/webapi:local
```
2. On the Debian VM (or self-hosted runner):
```bash
sudo mkdir -p /opt/port-management/{logs,deployments}
sudo chown $(whoami) /opt/port-management -R
./Backend/ci/deploy.sh ghcr.io/<OWNER>/webapi:local
```

Next steps / Checklist before enabling automated deploys
- [ ] Create secret `GHCR_PAT` (recommended) with appropriate scopes.
- [ ] Install and register a self-hosted runner on the Debian VM (or on a machine with VPN access to that VM).
- [ ] Ensure Docker is installed and the runner user has permission to run Docker commands.
- [ ] Optionally review and edit `docker-compose.yml` to add any dependency services (DB, caches) required by `WebApi`.
 - [ ] Optionally review and edit `docker-compose.yml` to add any dependency services (DB, caches) required by `WebApi` and `SchedulingService`.

If you want, I can:
- Create a systemd unit example that runs the self-hosted runner as a service on Debian.
- Add an SSH-based fallback deploy job for environments where installing a self-hosted runner is not possible.
