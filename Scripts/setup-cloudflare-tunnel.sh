#!/bin/bash
# Cloudflare Tunnel Setup Script
# Run this on your VM to set up the tunnel

set -e

echo "========================================="
echo "Cloudflare Tunnel Setup for LEI-SEM5-PI"
echo "========================================="
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check if running on Linux
if [[ "$OSTYPE" != "linux-gnu"* ]]; then
    echo -e "${RED}Error: This script must be run on Linux${NC}"
    exit 1
fi

# Check if cloudflared is installed
if ! command -v cloudflared &> /dev/null; then
    echo -e "${YELLOW}Cloudflared not found. Installing...${NC}"
    
    # Detect architecture
    ARCH=$(uname -m)
    if [ "$ARCH" = "x86_64" ]; then
        PACKAGE="cloudflared-linux-amd64.deb"
    elif [ "$ARCH" = "aarch64" ]; then
        PACKAGE="cloudflared-linux-arm64.deb"
    else
        echo -e "${RED}Unsupported architecture: $ARCH${NC}"
        exit 1
    fi
    
    wget -q "https://github.com/cloudflare/cloudflared/releases/latest/download/$PACKAGE"
    sudo dpkg -i "$PACKAGE"
    rm "$PACKAGE"
    
    echo -e "${GREEN}Cloudflared installed successfully${NC}"
else
    echo -e "${GREEN}Cloudflared is already installed (version: $(cloudflared --version))${NC}"
fi

echo ""
echo "========================================="
echo "Next Steps:"
echo "========================================="
echo ""
echo "1. Authenticate with Cloudflare:"
echo "   ${YELLOW}cloudflared tunnel login${NC}"
echo ""
echo "2. Create a tunnel:"
echo "   ${YELLOW}cloudflared tunnel create lei-sem5-pi${NC}"
echo ""
echo "3. Copy the credentials file:"
echo "   ${YELLOW}cp ~/.cloudflared/<TUNNEL_ID>.json ~/LEI-SEM5-PI-2025-26-3DE-02/cloudflared/credentials.json${NC}"
echo ""
echo "4. Update cloudflared/config.yml with:"
echo "   - Your tunnel ID"
echo "   - Your domain names"
echo ""
echo "5. Create DNS records:"
echo "   ${YELLOW}cloudflared tunnel route dns lei-sem5-pi frontend.yourdomain.com${NC}"
echo "   ${YELLOW}cloudflared tunnel route dns lei-sem5-pi api.yourdomain.com${NC}"
echo "   ${YELLOW}cloudflared tunnel route dns lei-sem5-pi scheduling.yourdomain.com${NC}"
echo ""
echo "6. Update your .env file with the new public URLs"
echo ""
echo "7. Update Google OAuth settings in Google Cloud Console"
echo ""
echo "8. Deploy:"
echo "   ${YELLOW}docker compose up -d --build${NC}"
echo ""
echo "For detailed instructions, see: cloudflared/README.md"
echo ""
