#!/bin/bash
set -e

# Configuration
APP_NAME_WEBAPI="lei-sem5-pi-webapi"
APP_NAME_SCHEDULING="lei-sem5-pi-scheduling"
DEPLOY_DIR="/var/www/lei-sem5-pi"
PUBLISH_ROOT="$(cd "$(dirname "$0")/.." && pwd)/publish/backend"
LOG_DIR="/var/log/deployments"
TIMESTAMP=$(date +%F_%H-%M-%S)
LOG_FILE="$LOG_DIR/deploy_$TIMESTAMP.log"

# Create log directory with fallback
mkdir -p "$LOG_DIR" 2>/dev/null || LOG_DIR="/tmp/deployments" && mkdir -p "$LOG_DIR"

# Detect if running as root
if [ "$EUID" -eq 0 ]; then
    SUDO=""
else
    SUDO="sudo"
fi

echo "[$(date)] Deploying apps..." | tee -a "$LOG_FILE"

# Basic checks
if [ ! -d "$PUBLISH_ROOT" ]; then
    echo "[ERROR] Publish directory not found: $PUBLISH_ROOT" | tee -a "$LOG_FILE"
    exit 1
fi

# Stop the application services (if they exist)
echo "[$(date)] Stopping services..." | tee -a "$LOG_FILE"
$SUDO systemctl stop $APP_NAME_SCHEDULING || echo "[INFO] $APP_NAME_SCHEDULING service not found or already stopped" | tee -a "$LOG_FILE"
$SUDO systemctl stop $APP_NAME_WEBAPI || echo "[INFO] $APP_NAME_WEBAPI service not found or already stopped" | tee -a "$LOG_FILE"

# Backup current deployment
if [ -d "$DEPLOY_DIR" ] && [ "$(ls -A $DEPLOY_DIR)" ]; then
    BACKUP_DIR="$DEPLOY_DIR.backup.$TIMESTAMP"
    echo "[$(date)] Creating backup: $BACKUP_DIR" | tee -a "$LOG_FILE"
    $SUDO cp -r "$DEPLOY_DIR" "$BACKUP_DIR"
fi

# Deploy new version: copy WebApi and SchedulingService directories
echo "[$(date)] Copying files to $DEPLOY_DIR..." | tee -a "$LOG_FILE"
$SUDO mkdir -p "$DEPLOY_DIR"
$SUDO rm -rf "$DEPLOY_DIR"/*

$SUDO mkdir -p "$DEPLOY_DIR/WebApi"
$SUDO mkdir -p "$DEPLOY_DIR/SchedulingService"

$SUDO cp -r "$PUBLISH_ROOT/WebApi"/* "$DEPLOY_DIR/WebApi/"
$SUDO cp -r "$PUBLISH_ROOT/SchedulingService"/* "$DEPLOY_DIR/SchedulingService/"

# Set proper permissions
echo "[$(date)] Setting permissions..." | tee -a "$LOG_FILE"
$SUDO chown -R www-data:www-data "$DEPLOY_DIR"
$SUDO chmod -R 755 "$DEPLOY_DIR"

# Start the services (if unit files exist)
echo "[$(date)] Starting services..." | tee -a "$LOG_FILE"
$SUDO systemctl start $APP_NAME_WEBAPI || echo "[WARNING] Could not start $APP_NAME_WEBAPI - ensure the service unit exists" | tee -a "$LOG_FILE"
$SUDO systemctl start $APP_NAME_SCHEDULING || echo "[WARNING] Could not start $APP_NAME_SCHEDULING - ensure the service unit exists" | tee -a "$LOG_FILE"

# Verify service(s) status
sleep 2
if $SUDO systemctl is-active --quiet $APP_NAME_WEBAPI; then
    echo "[$(date)] $APP_NAME_WEBAPI is running." | tee -a "$LOG_FILE"
else
    echo "[WARNING] $APP_NAME_WEBAPI not running" | tee -a "$LOG_FILE"
fi

if $SUDO systemctl is-active --quiet $APP_NAME_SCHEDULING; then
    echo "[$(date)] $APP_NAME_SCHEDULING is running." | tee -a "$LOG_FILE"
else
    echo "[WARNING] $APP_NAME_SCHEDULING not running" | tee -a "$LOG_FILE"
fi

echo "[$(date)] Deployment log saved to: $LOG_FILE"