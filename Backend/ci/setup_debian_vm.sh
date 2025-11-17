#!/usr/bin/env bash
set -euo pipefail

## setup_debian_vm.sh
## Idempotent script to prepare a Debian VM for deployments:
## - install Docker and docker-compose plugin
## - create a 'deploy' user and add to 'docker' group
## - enable and start docker service
## - optionally install & register a GitHub Actions self-hosted runner

usage() {
  cat <<EOF
Usage: sudo bash setup_debian_vm.sh [--install-runner]

Environment variables for runner registration (required only with --install-runner):
  RUNNER_URL   - the repository or org URL (e.g. https://github.com/OWNER/REPO)
  RUNNER_TOKEN - the registration token obtained from GitHub Actions settings
  RUNNER_NAME  - optional runner name (default: "debian-runner-$(hostname)")
  RUNNER_LABELS- optional labels comma separated (default: "self-hosted,linux")

Example:
  sudo RUNNER_URL=https://github.com/ORG/REPO RUNNER_TOKEN=abc123 \ 
       bash setup_debian_vm.sh --install-runner
EOF
}

INSTALL_RUNNER=false
while [[ $# -gt 0 ]]; do
  case $1 in
    --install-runner) INSTALL_RUNNER=true; shift ;;
    -h|--help) usage; exit 0 ;;
    *) echo "Unknown arg: $1"; usage; exit 2 ;;
  esac
done

echo "==> Starting VM setup"

# ensure running as root
if [ "$EUID" -ne 0 ]; then
  echo "Please run as root or with sudo"
  exit 1
fi

apt-get update -y
apt-get install -y --no-install-recommends ca-certificates curl gnupg lsb-release apt-transport-https

if ! command -v docker >/dev/null 2>&1; then
  echo "==> Installing Docker Engine"
  mkdir -p /etc/apt/keyrings
  curl -fsSL https://download.docker.com/linux/debian/gpg | gpg --dearmor -o /etc/apt/keyrings/docker.gpg
  echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/debian $(lsb_release -cs) stable" \
    > /etc/apt/sources.list.d/docker.list
  apt-get update -y
  apt-get install -y --no-install-recommends docker-ce docker-ce-cli containerd.io
else
  echo "Docker already installed"
fi

if ! docker info >/dev/null 2>&1; then
  echo "Docker not responding; enabling and starting service"
  systemctl enable docker
  systemctl start docker
fi

if ! dpkg -s docker-compose-plugin >/dev/null 2>&1; then
  echo "==> Installing docker-compose plugin"
  apt-get install -y --no-install-recommends docker-compose-plugin
else
  echo "docker-compose plugin already installed"
fi

# Create deploy user if missing
if ! id -u deploy >/dev/null 2>&1; then
  echo "==> Creating 'deploy' user"
  useradd -m -s /bin/bash deploy || true
  echo "Created user 'deploy'"
else
  echo "User 'deploy' already exists"
fi

usermod -aG docker deploy || true

echo "==> Ensuring docker service is enabled and running"
systemctl enable docker
systemctl restart docker

echo "==> Adjusting permissions for /opt/webapi (deploy dir suggested)"
mkdir -p /opt/webapi
chown -R deploy:deploy /opt/webapi

if [ "$INSTALL_RUNNER" = true ]; then
  echo "==> Runner installation requested"
  if [ -z "${RUNNER_URL:-}" ] || [ -z "${RUNNER_TOKEN:-}" ]; then
    echo "RUNNER_URL and RUNNER_TOKEN must be set in the environment for runner registration"
    exit 3
  fi

  RUNNER_NAME=${RUNNER_NAME:-"debian-runner-$(hostname)"}
  RUNNER_LABELS=${RUNNER_LABELS:-"self-hosted,linux"}

  RUNNER_DIR=/opt/actions-runner
  if [ -d "$RUNNER_DIR" ]; then
    echo "Runner directory $RUNNER_DIR already exists"
  else
    mkdir -p $RUNNER_DIR
    cd $RUNNER_DIR
    echo "Downloading GitHub Actions runner (stable)"
    # using a fixed known version for stability; update as needed
    RUNNER_VER=2.305.0
    ARCH=x64
    TAR_NAME=actions-runner-linux-$ARCH-$RUNNER_VER.tar.gz
    curl -O -L https://github.com/actions/runner/releases/download/v$RUNNER_VER/$TAR_NAME
    tar xzf $TAR_NAME
    chown -R deploy:deploy $RUNNER_DIR
  fi

  cd $RUNNER_DIR
  if [ ! -f .runner ]; then
    echo "Configuring runner for $RUNNER_URL"
    sudo -u deploy bash -c "./config.sh --url '$RUNNER_URL' --token '$RUNNER_TOKEN' --name '$RUNNER_NAME' --labels '$RUNNER_LABELS' --unattended"

    echo "Installing runner service"
    sudo -u deploy bash -c "sudo ./svc.sh install"
    sudo -u deploy bash -c "sudo ./svc.sh start"
  else
    echo "Runner appears already configured"
  fi
fi

echo "==> Setup complete"
echo "Next steps: ensure the repository secrets (SSH keys / runner token) are handled securely. Use the 'deploy' user to run deployment scripts or adjust sudoers as needed."
