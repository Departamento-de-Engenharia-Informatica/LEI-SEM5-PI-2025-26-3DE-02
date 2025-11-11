#!/bin/bash
set -e

# Configuration
APP_NAME="lei-sem5-pi-webapp"
DEPLOY_DIR="/var/www/$APP_NAME"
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

# Get the script directory (where this script is located)
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
# PROJECT_ROOT is one level up from Scripts folder
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"
SOURCE_DIR="$PROJECT_ROOT/publish/backend"

mkdir -p "$LOG_DIR" "$DEPLOY_DIR"

echo "[$(date)] Deploying $APP_NAME..." | tee -a "$LOG_FILE"

# Check if source directory exists
if [ ! -d "$SOURCE_DIR" ]; then
    echo "[ERROR] Source directory not found: $SOURCE_DIR" | tee -a "$LOG_FILE"
    echo "Please run build.sh first!" | tee -a "$LOG_FILE"
    exit 1
fi

# Stop the application service
echo "[$(date)] Stopping $APP_NAME service..." | tee -a "$LOG_FILE"
$SUDO systemctl stop $APP_NAME || echo "[WARNING] Service $APP_NAME not found or already stopped" | tee -a "$LOG_FILE"

# Backup current deployment (if exists)
if [ -d "$DEPLOY_DIR" ] && [ "$(ls -A $DEPLOY_DIR)" ]; then
    BACKUP_DIR="$DEPLOY_DIR.backup.$TIMESTAMP"
    echo "[$(date)] Creating backup: $BACKUP_DIR" | tee -a "$LOG_FILE"
    $SUDO cp -r "$DEPLOY_DIR" "$BACKUP_DIR"
fi

# Deploy new version
echo "[$(date)] Copying files to $DEPLOY_DIR..." | tee -a "$LOG_FILE"
$SUDO mkdir -p "$DEPLOY_DIR"
$SUDO cp -r "$SOURCE_DIR"/* "$DEPLOY_DIR/"

# Set proper permissions
echo "[$(date)] Setting permissions..." | tee -a "$LOG_FILE"
$SUDO chown -R www-data:www-data "$DEPLOY_DIR"
$SUDO chmod -R 755 "$DEPLOY_DIR"

# Start the application service
echo "[$(date)] Starting $APP_NAME service..." | tee -a "$LOG_FILE"
$SUDO systemctl start $APP_NAME

# Verify service is running
sleep 2
if $SUDO systemctl is-active --quiet $APP_NAME; then
    echo "[$(date)] Deployment completed successfully! Service is running." | tee -a "$LOG_FILE"
else
    echo "[ERROR] Service failed to start! Check logs with: sudo journalctl -u $APP_NAME" | tee -a "$LOG_FILE"
    exit 1
fi

echo "[$(date)] Deployment log saved to: $LOG_FILE"
