#!/bin/bash
set -e

LOG_DIR="/var/log/deployments"
mkdir -p "$LOG_DIR" 2>/dev/null || LOG_DIR="/tmp/deployments" && mkdir -p "$LOG_DIR"

echo "[$(date)] Starting build..." | tee -a "$LOG_DIR/build.log"

# Get the script directory (where this script is located)
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
# PROJECT_ROOT is the directory containing the Scripts folder
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"

echo "[DEBUG] SCRIPT_DIR: $SCRIPT_DIR" | tee -a "$LOG_DIR/build.log"
echo "[DEBUG] PROJECT_ROOT: $PROJECT_ROOT" | tee -a "$LOG_DIR/build.log"

# Build Backend
echo "[$(date)] Building backend..." | tee -a "$LOG_DIR/build.log"
cd "$PROJECT_ROOT/Backend" || { echo "Error: Cannot find Backend at $PROJECT_ROOT/Backend"; exit 1; }
dotnet restore LEI-SEM5-PI-2025-26-3DE-02.sln
dotnet publish LEI-SEM5-PI-2025-26-3DE-02.sln -c Release -o "$PROJECT_ROOT/publish/backend"

# Build Frontend
echo "[$(date)] Building frontend..." | tee -a "$LOG_DIR/build.log"
cd "$PROJECT_ROOT/frontend"
export NODE_OPTIONS="--max-old-space-size=4096"
npm ci
npm run build

# Copy frontend build to backend wwwroot
echo "[$(date)] Copying frontend to backend wwwroot..." | tee -a "$LOG_DIR/build.log"
mkdir -p "$PROJECT_ROOT/publish/backend/wwwroot"
cp -r dist/* "$PROJECT_ROOT/publish/backend/wwwroot/"

echo "[$(date)] Build finished successfully!" | tee -a "$LOG_DIR/build.log"
echo "Published to: $PROJECT_ROOT/publish/backend"
