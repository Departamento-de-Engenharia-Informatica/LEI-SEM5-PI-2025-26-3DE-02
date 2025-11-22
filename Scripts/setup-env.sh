#!/bin/bash
set -e

# This script sets up the environment on a fresh Ubuntu VM.
# Run this as root or with sudo.

echo "Updating system packages..."
apt-get update && apt-get upgrade -y

echo "Installing dependencies..."
# Install .NET 8.0 Runtime
wget https://packages.microsoft.com/config/ubuntu/$(lsb_release -rs)/packages-microsoft-prod.deb -O packages-microsoft-prod.deb
dpkg -i packages-microsoft-prod.deb
rm packages-microsoft-prod.deb
apt-get update
apt-get install -y aspnetcore-runtime-8.0

# Install SWI-Prolog
apt-add-repository ppa:swi-prolog/stable -y
apt-get update
apt-get install -y swi-prolog

# Install Nginx
apt-get install -y nginx

# Create application directory
mkdir -p /var/www/lei-sem5-pi
chown -R www-data:www-data /var/www/lei-sem5-pi

# Copy systemd service files
# Assuming this script is run from the Scripts directory or the repo root
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
if [ -f "$SCRIPT_DIR/lei-sem5-pi-webapi.service" ]; then
    cp "$SCRIPT_DIR/lei-sem5-pi-webapi.service" /etc/systemd/system/
    cp "$SCRIPT_DIR/lei-sem5-pi-scheduling.service" /etc/systemd/system/
    
    systemctl daemon-reload
    systemctl enable lei-sem5-pi-webapi
    systemctl enable lei-sem5-pi-scheduling
else
    echo "Warning: Systemd service files not found in $SCRIPT_DIR. Please copy them manually to /etc/systemd/system/"
fi

# Configure Nginx (Basic reverse proxy)
cat > /etc/nginx/sites-available/lei-sem5-pi <<EOF
server {
    listen 80;
    server_name _;

    # Frontend (Static files)
    location / {
        root /var/www/lei-sem5-pi/frontend;
        try_files \$uri \$uri/ /index.html;
    }

    # Backend API
    location /api {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection keep-alive;
        proxy_set_header Host \$host;
        proxy_cache_bypass \$http_upgrade;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
    }

    # Scheduling Service (if exposed directly, otherwise backend calls it internally)
    # location /scheduler {
    #     proxy_pass http://localhost:8081;
    # }
}
EOF

ln -sf /etc/nginx/sites-available/lei-sem5-pi /etc/nginx/sites-enabled/
rm -f /etc/nginx/sites-enabled/default
nginx -t && systemctl reload nginx

echo "Environment setup complete!"
