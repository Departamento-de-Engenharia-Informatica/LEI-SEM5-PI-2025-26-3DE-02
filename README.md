# LEI-SEM5-PI-2025-26-3DE-02

## Deployment

This project supports deployment via Docker Compose and includes Cloudflare Tunnel support for public access.

### Local Development
See individual component READMEs in `Backend/` and `Frontend/` directories.

### Production Deployment with Cloudflare Tunnel

The application can be exposed to the internet using Cloudflare Tunnel, eliminating the need for VPN access while maintaining security through Google OAuth authentication.

**Quick Start:**
1. Follow the setup guide in [`cloudflared/README.md`](./cloudflared/README.md)
2. Run the setup script: `bash Scripts/setup-cloudflare-tunnel.sh`
3. Update environment variables as documented in [`cloudflared/ENVIRONMENT_VARIABLES.md`](./cloudflared/ENVIRONMENT_VARIABLES.md)
4. Deploy: `docker compose up -d --build`

**Documentation:**
- [Cloudflare Tunnel Setup Guide](./cloudflared/README.md) - Complete setup instructions
- [Environment Variables Reference](./cloudflared/ENVIRONMENT_VARIABLES.md) - All required configuration
- [Setup Script](./Scripts/setup-cloudflare-tunnel.sh) - Automated installation helper

### Deployment without Cloudflare Tunnel

To deploy on a private network only, comment out the `cloudflared` service in `docker-compose.yml` and use local network IP addresses in your environment variables.
