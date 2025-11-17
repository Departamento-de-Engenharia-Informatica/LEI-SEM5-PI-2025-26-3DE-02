#!/usr/bin/env bash
set -euo pipefail

# Simple deploy script for Debian VM (run on the VM or a self-hosted runner inside the private network)
# Usage: ./deploy.sh <image> [container_name]
# For scheduling service use container name 'port-scheduling' and port 5183

IMAGE=${1:-}
CONTAINER_NAME=${2:-port-webapi}
LOG_DIR=${3:-/opt/port-management/logs}
DEPLOY_DIR=${4:-/opt/port-management/deployments}
PORT_MAPPING=${5:-5182:80}

if [ -z "$IMAGE" ]; then
  echo "Usage: $0 <image> [container_name]"
  exit 2
fi

mkdir -p "$LOG_DIR"
mkdir -p "$DEPLOY_DIR"

TIMESTAMP=$(date -u +"%Y%m%dT%H%M%SZ")
DEPLOY_LOG="$DEPLOY_DIR/deploy-${TIMESTAMP}.log"

echo "Deploying image: $IMAGE" | tee -a "$DEPLOY_LOG"

echo "Pulling image..." | tee -a "$DEPLOY_LOG"
echo "Pulling image (will continue if local image exists) ..." | tee -a "$DEPLOY_LOG"
if docker pull "$IMAGE" 2>&1 | tee -a "$DEPLOY_LOG"; then
  echo "Pulled $IMAGE from registry" | tee -a "$DEPLOY_LOG"
else
  echo "Warning: docker pull failed for $IMAGE" | tee -a "$DEPLOY_LOG"
  # If a local image with the same name:tag exists, continue; otherwise abort
  if [ -n "$(docker images -q "$IMAGE")" ]; then
    echo "Local image for $IMAGE exists; continuing with local image" | tee -a "$DEPLOY_LOG"
  else
    echo "No local image found for $IMAGE; aborting deploy" | tee -a "$DEPLOY_LOG"
    exit 1
  fi
fi
if [ -n "${GHCR_PAT:-}" ]; then
  GHCR_USER=${GHCR_USER:-$USER}
  echo "Logging in to ghcr.io as $GHCR_USER" | tee -a "$DEPLOY_LOG"
  echo "$GHCR_PAT" | docker login ghcr.io -u "$GHCR_USER" --password-stdin 2>&1 | tee -a "$DEPLOY_LOG" || true
fi

docker pull "$IMAGE" 2>&1 | tee -a "$DEPLOY_LOG"

EXISTING=$(docker ps -q -f name="^/${CONTAINER_NAME}$" || true)
if [ -n "$EXISTING" ]; then
  echo "Stopping existing container $CONTAINER_NAME" | tee -a "$DEPLOY_LOG"
  docker rm -f "$CONTAINER_NAME" 2>&1 | tee -a "$DEPLOY_LOG" || true
fi

echo "Starting container $CONTAINER_NAME" | tee -a "$DEPLOY_LOG"
# Determine service name from container name (strip leading 'port-')
SERVICE="$CONTAINER_NAME"
SERVICE=${SERVICE#port-}

# Look for optional configuration files on the host and add mounts/args
CONFIG_PATH="/opt/port-management/config/${SERVICE}.appsettings.Production.json"
ENV_PATH="/opt/port-management/secrets/${SERVICE}.env"
CONFIG_MOUNT=""
ENV_ARGS=""
DP_PATH="/opt/port-management/dataprotection"
DP_MOUNT=""

if [ -f "$CONFIG_PATH" ]; then
  echo "Found config file for $SERVICE -> $CONFIG_PATH" | tee -a "$DEPLOY_LOG"
  CONFIG_MOUNT="-v $CONFIG_PATH:/app/appsettings.Production.json:ro"
fi

if [ -f "$ENV_PATH" ]; then
  echo "Found env file for $SERVICE -> $ENV_PATH" | tee -a "$DEPLOY_LOG"
  ENV_ARGS="--env-file $ENV_PATH"
fi

if [ -d "$DP_PATH" ]; then
  echo "Found DataProtection keys dir -> $DP_PATH" | tee -a "$DEPLOY_LOG"
  DP_MOUNT="-v $DP_PATH:/root/.aspnet/DataProtection-Keys:rw"
fi

docker run -d \
  --name "$CONTAINER_NAME" \
  --restart unless-stopped \
  $ENV_ARGS \
  $CONFIG_MOUNT \
  $DP_MOUNT \
  -p ${PORT_MAPPING} \
  -v "$LOG_DIR":/var/log/port-management \
  "$IMAGE" 2>&1 | tee -a "$DEPLOY_LOG"

echo "Saving container logs to $DEPLOY_DIR/container-${TIMESTAMP}.log" | tee -a "$DEPLOY_LOG"
docker logs --since 1m "$CONTAINER_NAME" &> "$DEPLOY_DIR/container-${TIMESTAMP}.log" || true

echo "Archiving logs" | tee -a "$DEPLOY_LOG"
tar -czf "$DEPLOY_DIR/logs-${TIMESTAMP}.tar.gz" -C "$LOG_DIR" . || true

echo "Deployment finished" | tee -a "$DEPLOY_LOG"
echo "$DEPLOY_LOG"
