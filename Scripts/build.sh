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

# Build & publish Backend WebApi and SchedulingService
echo "[$(date)] Building and publishing backend projects..." | tee -a "$LOG_DIR/build.log"
cd "$PROJECT_ROOT/Backend" || { echo "Error: Cannot find Backend at $PROJECT_ROOT/Backend"; exit 1; }

# solution restore/build
dotnet restore LEI-SEM5-PI-2025-26-3DE-02.sln

PUBLISH_ROOT="$PROJECT_ROOT/publish/backend"
rm -rf "$PUBLISH_ROOT"
mkdir -p "$PUBLISH_ROOT"

# Publish WebApi
echo "[$(date)] Publishing WebApi..." | tee -a "$LOG_DIR/build.log"
dotnet publish ./WebApi/WebApi.csproj -c Release -o "$PUBLISH_ROOT/WebApi"

# Publish SchedulingService (Prolog)
echo "[$(date)] Publishing SchedulingService (Prolog)..." | tee -a "$LOG_DIR/build.log"
mkdir -p "$PUBLISH_ROOT/SchedulingService"
cp -r ./PrologSchedulingService/* "$PUBLISH_ROOT/SchedulingService/"

# Copy frontend build to backend wwwroot (WebApi)
echo "[$(date)] Building frontend..." | tee -a "$LOG_DIR/build.log"
cd "$PROJECT_ROOT/frontend"
export NODE_OPTIONS="--max-old-space-size=4096"
npm ci
npm run build

echo "[$(date)] Copying frontend to backend wwwroot..." | tee -a "$LOG_DIR/build.log"
mkdir -p "$PUBLISH_ROOT/WebApi/wwwroot"
cp -r dist/* "$PUBLISH_ROOT/WebApi/wwwroot/"

# Also publish frontend artifacts to a dedicated publish/frontend folder
# so deploy scripts that expect a separate frontend publish directory can find it.
PUBLISH_FRONTEND="$PROJECT_ROOT/publish/frontend"
rm -rf "$PUBLISH_FRONTEND"
mkdir -p "$PUBLISH_FRONTEND"
cp -r dist/* "$PUBLISH_FRONTEND/"

echo "[$(date)] Build finished successfully!" | tee -a "$LOG_DIR/build.log"
echo "Published to: $PUBLISH_ROOT"