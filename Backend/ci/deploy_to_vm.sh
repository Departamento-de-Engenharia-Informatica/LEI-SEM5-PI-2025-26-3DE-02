#!/usr/bin/env bash
set -euo pipefail

# deploy_to_vm.sh
# Usage (on remote machine):
#   ./deploy_to_vm.sh /opt/webapi

DEPLOY_DIR=${1:-/opt/webapi}
mkdir -p "$DEPLOY_DIR"

echo "Deploy dir: $DEPLOY_DIR"

# If an image tar exists, load it
if [ -f "$DEPLOY_DIR/webapi_image.tar" ]; then
  echo "Loading docker image from $DEPLOY_DIR/webapi_image.tar"
  docker load -i "$DEPLOY_DIR/webapi_image.tar"
fi

cd "$DEPLOY_DIR"

if [ -f docker-compose.webapi.yml ]; then
  echo "Bringing up docker-compose services"
  docker-compose -f docker-compose.webapi.yml pull || true
  docker-compose -f docker-compose.webapi.yml up -d --remove-orphans
  echo "Collecting logs"
  docker-compose -f docker-compose.webapi.yml logs --no-color > deploy_logs.txt || true
  echo "Deployment finished"
else
  echo "docker-compose.webapi.yml not found in $DEPLOY_DIR"
  exit 2
fi
