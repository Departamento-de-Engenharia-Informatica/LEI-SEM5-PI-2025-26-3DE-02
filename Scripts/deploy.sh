#!/usr/bin/env bash
set -euo pipefail

# Automated deploy script for LEI-SEM5-PI
# - builds frontend (Node 20 required)
# - publishes WebApi
# - packages Prolog scheduling files
# - converts Prolog files to UTF-8 if needed
# - copies artifacts to deploy targets
# - sets permissions, restarts services, archives logs and test results

ROOT="/opt/lei-sem5-pi"
LOGDIR="/var/www/lei-sem5-pi/logs"
ARTIFACTS="$ROOT/artifacts"
TIMESTAMP=$(date -u +"%Y%m%dT%H%M%SZ")
WEBAPI_PROJECT="$ROOT/Backend/WebApi/WebApi.csproj"
FRONTEND_DIR="$ROOT/frontend"
PROLOG_DIR="$ROOT/Backend/PrologSchedulingService"
DEPLOY_DIR="/var/www/lei-sem5-pi"

APP_WEBAPI="lei-sem5-pi-webapi"
APP_SCHED="lei-sem5-pi-scheduling"

mkdir -p "$LOGDIR" "$ARTIFACTS" "$ARTIFACTS/frontend" "$ARTIFACTS/WebApi" "$ARTIFACTS/SchedulingService"
LOGFILE="$LOGDIR/deploy-$TIMESTAMP.log"

echo "==== Deploy started $TIMESTAMP UTC ====" | tee -a "$LOGFILE"

pushd "$ROOT" >/dev/null || exit 1

# Optional: update repo if present
if [ -d .git ]; then
    echo "Pulling latest changes..." | tee -a "$LOGFILE"
    git pull --rebase --autostash || echo "git pull failed, continuing" | tee -a "$LOGFILE"
fi

# FRONTEND: build in-place (CI build preferred to avoid Node mismatch on VM)
if [ -d "$FRONTEND_DIR" ]; then
    echo "Building frontend..." | tee -a "$LOGFILE"
    pushd "$FRONTEND_DIR" >/dev/null
    if command -v npm >/dev/null 2>&1; then
        npm ci --silent || true
        npm run build --silent || true
        rm -rf "$ARTIFACTS/frontend"/* || true
        cp -r dist/* "$ARTIFACTS/frontend/" 2>/dev/null || true
    else
        echo "npm not found; skipping frontend build" | tee -a "$LOGFILE"
    fi
    popd >/dev/null
fi

# WEBAPI: publish
if [ -f "$WEBAPI_PROJECT" ]; then
    echo "Publishing WebApi..." | tee -a "$LOGFILE"
    dotnet publish "$WEBAPI_PROJECT" -c Release -o "$ARTIFACTS/WebApi" |& tee -a "$LOGFILE" || echo "dotnet publish may have failed" | tee -a "$LOGFILE"
else
    echo "WebApi project not found at $WEBAPI_PROJECT" | tee -a "$LOGFILE"
fi

# SCHEDULING: package Prolog files
if [ -d "$PROLOG_DIR" ]; then
    echo "Packaging Prolog scheduling files..." | tee -a "$LOGFILE"
    rm -rf "$ARTIFACTS/SchedulingService"/* || true
    cp -r "$PROLOG_DIR"/* "$ARTIFACTS/SchedulingService/" || true
else
    echo "Prolog directory not found: $PROLOG_DIR" | tee -a "$LOGFILE"
fi

# Deploy artifacts to targets
echo "Deploying artifacts to $DEPLOY_DIR" | tee -a "$LOGFILE"
sudo mkdir -p "$DEPLOY_DIR/frontend" "$DEPLOY_DIR/WebApi" || true

# Frontend copy
if [ -d "$ARTIFACTS/frontend" ] && [ "$(ls -A "$ARTIFACTS/frontend")" ]; then
    echo "Copying frontend..." | tee -a "$LOGFILE"
    sudo rsync -a --delete "$ARTIFACTS/frontend/" "$DEPLOY_DIR/frontend/" || sudo cp -r "$ARTIFACTS/frontend/"* "$DEPLOY_DIR/frontend/" || true
else
    echo "No frontend artifacts to deploy" | tee -a "$LOGFILE"
fi

# WebApi copy
if [ -d "$ARTIFACTS/WebApi" ] && [ "$(ls -A "$ARTIFACTS/WebApi")" ]; then
    echo "Copying WebApi..." | tee -a "$LOGFILE"
    sudo rm -rf "$DEPLOY_DIR/WebApi"/* || true
    sudo cp -r "$ARTIFACTS/WebApi/"* "$DEPLOY_DIR/WebApi/" || true
fi

# Prolog copy
if [ -d "$ARTIFACTS/SchedulingService" ] && [ "$(ls -A "$ARTIFACTS/SchedulingService")" ]; then
    echo "Copying Prolog scheduling files..." | tee -a "$LOGFILE"
    sudo rm -rf "$PROLOG_DIR"/* || true
    sudo cp -r "$ARTIFACTS/SchedulingService/"* "$PROLOG_DIR/" || true
fi

# Permissions
echo "Setting permissions..." | tee -a "$LOGFILE"
sudo chown -R www-data:www-data "$DEPLOY_DIR" "$PROLOG_DIR" || true
sudo chmod -R u+rX "$PROLOG_DIR" || true

# Ensure locale available for Prolog
if ! locale -a | grep -qi "en_US.utf"; then
    echo "Generating en_US.UTF-8 locale..." | tee -a "$LOGFILE"
    sudo locale-gen en_US.UTF-8 || true
    sudo update-locale LANG=en_US.UTF-8 || true
fi

# Convert .pl to UTF-8 where necessary (safe backup .bak)
echo "Converting .pl files to UTF-8 where needed..." | tee -a "$LOGFILE"
sudo apt-get update -y || true
sudo apt-get install -y dos2unix || true
for f in "$PROLOG_DIR"/*.pl; do
    [ -f "$f" ] || continue
    charset=$(file -bi "$f" | sed -n 's/.*charset=//p' || echo "")
    if [ -z "$charset" ] || [ "${charset,,}" != "utf-8" ]; then
        echo "Converting $f (detected: ${charset:-unknown})" | tee -a "$LOGFILE"
        sudo cp -p "$f" "$f.bak" || true
        sudo iconv -f "${charset:-WINDOWS-1252}" -t UTF-8 "$f.bak" -o "$f" 2>/dev/null || sudo mv "$f.bak" "$f" || true
        sudo dos2unix "$f" >/dev/null 2>&1 || true
    else
        echo "OK: $f already UTF-8" | tee -a "$LOGFILE"
    fi
done

# Reload systemd and restart services
echo "Reloading systemd and restarting services..." | tee -a "$LOGFILE"
sudo systemctl daemon-reload || true
sudo systemctl restart "$APP_WEBAPI" || true
sudo systemctl restart "$APP_SCHED" || true
sudo systemctl restart nginx || true

# Archive journals and run health checks
echo "Collecting journals and running health checks..." | tee -a "$LOGFILE"
sudo journalctl -u "$APP_WEBAPI" -n 500 -o short > "$LOGDIR/webapi-journal-$TIMESTAMP.log" || true
sudo journalctl -u "$APP_SCHED" -n 500 -o short > "$LOGDIR/scheduling-journal-$TIMESTAMP.log" || true
sudo journalctl -u nginx -n 500 -o short > "$LOGDIR/nginx-journal-$TIMESTAMP.log" || true

echo "Health checks:" > "$LOGDIR/health-$TIMESTAMP.txt"
curl -fsS http://127.0.0.1/ >/dev/null 2>&1 && echo "frontend: ok" >> "$LOGDIR/health-$TIMESTAMP.txt" || echo "frontend: fail" >> "$LOGDIR/health-$TIMESTAMP.txt"
curl -fsS http://127.0.0.1/api/health >/dev/null 2>&1 && echo "webapi: ok" >> "$LOGDIR/health-$TIMESTAMP.txt" || echo "webapi: fail" >> "$LOGDIR/health-$TIMESTAMP.txt"
curl -fsS http://127.0.0.1:8081/health >/dev/null 2>&1 && echo "scheduling: ok" >> "$LOGDIR/health-$TIMESTAMP.txt" || echo "scheduling: fail" >> "$LOGDIR/health-$TIMESTAMP.txt"

# Run dotnet tests (if present) and save trx
if [ -d "$ROOT/Application.Tests" ] || [ -d "$ROOT/Domain.Tests" ] || [ -d "$ROOT/WebApi.Tests" ]; then
    echo "Running dotnet tests..." | tee -a "$LOGFILE"
    dotnet test "$ROOT" --logger "trx;LogFileName=$LOGDIR/dotnet-tests-$TIMESTAMP.trx" || true
fi

echo "==== Deploy finished $TIMESTAMP UTC ====" | tee -a "$LOGFILE"
popd >/dev/null || true

exit 0