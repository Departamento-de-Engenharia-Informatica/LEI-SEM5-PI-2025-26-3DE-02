#!/usr/bin/env bash
set -euo pipefail

# Release deploy helper for Debian VM
# Usage:
#  GHCR_PAT=xxxxx ./Backend/ci/release-deploy.sh [--no-pull] [--build-frontend]
#
# Behavior:
# - Ensures /opt/port-management dirs exist
# - Attempts docker login to ghcr.io if GHCR_PAT provided
# - Attempts to pull GHCR images (webapi, scheduling, frontend)
# - Falls back to local images if pull fails and local images exist
# - Optionally builds the frontend from ./frontend
# - Calls ./Backend/ci/deploy.sh for each service with recommended port mappings

REPO_OWNER="departamento-de-engenharia-informatica"
WEBAPI_IMG="ghcr.io/${REPO_OWNER}/webapi:latest"
SCHED_IMG="ghcr.io/${REPO_OWNER}/scheduling:latest"
FRONT_IMG="ghcr.io/${REPO_OWNER}/frontend:latest"

BUILD_FRONTEND=false
NO_PULL=false

while [[ $# -gt 0 ]]; do
  case "$1" in
    --build-frontend) BUILD_FRONTEND=true; shift ;;
    --no-pull) NO_PULL=true; shift ;;
    --webapi) WEBAPI_IMG="$2"; shift 2 ;;
    --scheduling) SCHED_IMG="$2"; shift 2 ;;
    --frontend) FRONT_IMG="$2"; shift 2 ;;
    -h|--help) echo "Usage: GHCR_PAT=... $0 [--build-frontend] [--no-pull] [--webapi IMG] [--scheduling IMG] [--frontend IMG]"; exit 0 ;;
    *) echo "Unknown arg: $1"; exit 2 ;;
  esac
done

echo "Release deploy helper"
echo "WEBAPI_IMG=$WEBAPI_IMG"
echo "SCHED_IMG=$SCHED_IMG"
echo "FRONT_IMG=$FRONT_IMG"
echo "BUILD_FRONTEND=$BUILD_FRONTEND  NO_PULL=$NO_PULL"

# Ensure directories
sudo mkdir -p /opt/port-management/config /opt/port-management/secrets /opt/port-management/dataprotection /opt/port-management/deployments /opt/port-management/logs
sudo chown $(whoami):$(whoami) /opt/port-management/config /opt/port-management/secrets /opt/port-management/dataprotection /opt/port-management/deployments /opt/port-management/logs
sudo chmod 700 /opt/port-management

if [ -n "${GHCR_PAT:-}" ]; then
  GHCR_USER=${GHCR_USER:-$(whoami)}
  echo "Logging in to ghcr.io as $GHCR_USER"
  echo "$GHCR_PAT" | docker login ghcr.io -u "$GHCR_USER" --password-stdin || {
    echo "docker login failed (check PAT and username)" >&2
  }
fi

pull_or_local() {
  local IMG="$1"
  if [ "$NO_PULL" = true ]; then
    echo "Skipping pull for $IMG (--no-pull)"
    return 1
  fi
  echo "Pulling $IMG..."
  if docker pull "$IMG"; then
    echo "Pulled $IMG"
    return 0
  else
    echo "Pull failed for $IMG"
    if [ -n "$(docker images -q "$IMG")" ]; then
      echo "Local image with same name exists for $IMG; will use local image"
      return 0
    fi
    return 1
  fi
}

# Try to pull images, otherwise check for local fallbacks
echo "Handling webapi image"
if ! pull_or_local "$WEBAPI_IMG"; then
  echo "WebApi image not available remotely or locally. Aborting." >&2
  exit 1
fi

echo "Handling scheduling image"
if ! pull_or_local "$SCHED_IMG"; then
  echo "Scheduling image not available remotely or locally. Aborting." >&2
  exit 1
fi

if [ "$BUILD_FRONTEND" = true ]; then
  echo "Building frontend locally (context: ./frontend)"
  (cd "$(dirname "$0")/../.." && DOCKER_BUILDKIT=0 docker build --no-cache --progress=plain -t frontend:local -f frontend/Dockerfile frontend)
  # tag local as FRONT_IMG if pull fails later
fi

echo "Handling frontend image"
if ! pull_or_local "$FRONT_IMG"; then
  if docker images -q frontend:local >/dev/null 2>&1; then
    echo "Tagging local frontend:local -> $FRONT_IMG"
    docker tag frontend:local "$FRONT_IMG"
  else
    echo "Frontend image not available remotely and no local build found. Aborting." >&2
    exit 1
  fi
fi

echo "Deploying services via Backend/ci/deploy.sh"
chmod +x Backend/ci/deploy.sh

echo "Deploy WebApi (5182 -> 5000)"
./Backend/ci/deploy.sh "$WEBAPI_IMG" port-webapi /opt/port-management/logs /opt/port-management/deployments 5182:5000

echo "Deploy SchedulingService (5183 -> 80)"
./Backend/ci/deploy.sh "$SCHED_IMG" port-scheduling /opt/port-management/scheduling-logs /opt/port-management/deployments 5183:80

echo "Deploy Frontend (8080 -> 80)"
./Backend/ci/deploy.sh "$FRONT_IMG" port-frontend /opt/port-management/frontend-logs /opt/port-management/deployments 8080:80

echo "Done. Containers now:" 
docker ps --filter name=port-

echo "Tail recent logs (press Ctrl+C to stop)"
echo "--- port-webapi ---"
docker logs --tail 200 -f port-webapi &
WEBAPI_LOG_PID=$!
echo "--- port-frontend ---"
docker logs --tail 200 -f port-frontend &
FRONT_LOG_PID=$!

wait $WEBAPI_LOG_PID $FRONT_LOG_PID || true
