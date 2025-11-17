# Environment variables and how to run locally (Windows PowerShell)

This file lists the environment variables expected by the backend services and example PowerShell commands to set them locally.

General notes
- The application will read values from `appsettings.json` and environment variables. For local secrets, prefer environment variables.
- In ASP.NET Core hierarchical keys use `__` (double underscore) as a separator. Example: `ConnectionStrings__DefaultConnection`.

Services and variables

SchedulingService (Backend/SchedulingService)
- `ExternalServices__BaseUrl` (e.g. `http://localhost:5000`)
- `ServiceAccount__TokenEndpoint` (e.g. `http://localhost:5000/api/auth/service-token`)
- `ServiceAccount__ClientId` (e.g. `scheduling-service`)
- `ServiceAccount__ClientSecret` (secret)
- `Prolog__SwiPrologHome` (path to swipl, e.g. `C:\Program Files\swipl`)
- `Prolog__ScriptPath` (path to `scheduler.pl`)

WebApi (Backend/WebApi)
- `ConnectionStrings__DefaultConnection` (full DB connection string)
- `Authentication__Google__ClientId`
- `Authentication__Google__ClientSecret`
- `Authentication__Jwt__SecretKey`
- `Authentication__ServiceAccount__ClientSecret`
- `Swipl__SwiPrologHome`
- `Swipl__ScriptPath`

Frontend (frontend)
- Provide environment-specific variables at build time if needed, e.g., `VITE_API_BASE_URL` or similar.

Example PowerShell temporary settings (only for current session):
```
$env:ConnectionStrings__DefaultConnection = 'Server=...;Database=...;User Id=...;Password=...;'
$env:Authentication__Jwt__SecretKey = 'super-secret-jwt-key'
$env:Authentication__ServiceAccount__ClientSecret = 'change-me-in-production'
$env:ServiceAccount__ClientSecret = 'change-me-in-production'
$env:Prolog__SwiPrologHome = 'C:\Program Files\swipl'
dotnet run --project Backend/WebApi/WebApi.csproj
dotnet run --project Backend/SchedulingService/SchedulingService.csproj
```

To set variables permanently for current user (PowerShell):
```
setx ConnectionStrings__DefaultConnection "Server=...;Database=...;User Id=...;Password=..."
setx Authentication__Jwt__SecretKey "super-secret-jwt-key"
```

Stop tracking local `appsettings.json` in Git (if already committed)
```
git rm --cached Backend/WebApi/appsettings.json
git rm --cached Backend/SchedulingService/appsettings.json
git commit -m "Stop tracking local appsettings.json"
git push
```

If secrets were committed in the past and you need to purge them from history, consider using the BFG Repo-Cleaner or `git filter-branch`. This is destructive and should be done carefully.

VPN / SSH access notes (private network)
---------------------------------------
- If the target Debian VM is on a private network, CI systems outside that network (like GitHub Actions hosted runners) cannot reach it directly unless you provide either a reachable endpoint (bastion), port forwarding, or run the CI inside the private network (self-hosted runner).

Options to deploy into a private network
- Self-hosted GitHub Actions runner (recommended):
  - Install a runner inside the same network or on a machine that has VPN access to the target VM. The runner will execute workflows locally and will be able to SSH to the VM without exposing the VM publicly.
  - Docs: https://docs.github.com/actions/hosting-your-own-runners

- Bastion / Jump host:
  - Expose a bastion host reachable by GitHub Actions (or the CI system). The workflow connects to the bastion and from there reaches the private VM. Protect the bastion with strict firewall and key-based access.

- VPN / Tunnel:
  - If you must use VPN, prefer establishing the VPN connection from a machine inside the CI runner environment (self-hosted runner) rather than adding VPN clients to GitHub-hosted runners. Storing VPN credentials should be done via GitHub Secrets and handled carefully.

Quick self-hosted runner example (Debian) — outline
```
# on the runner host (inside private network)
mkdir actions-runner && cd actions-runner
curl -O -L https://github.com/actions/runner/releases/download/v2.305.0/actions-runner-linux-x64-2.305.0.tar.gz
tar xzf ./actions-runner-linux-x64-2.305.0.tar.gz
./config.sh --url https://github.com/<OWNER>/<REPO> --token <RUNNER_TOKEN>
sudo ./svc.sh install
sudo ./svc.sh start
```

Security recommendations
- Use SSH keys (stored as GitHub Secrets) for SCP/SSH steps — never commit keys into the repo.
- Use a dedicated deploy user on the VM and limit sudo access to only what is necessary (e.g., `docker` commands).
- Archive logs and test results as CI artefacts for traceability (the workflow already uploads them).

Troubleshooting
- If the workflow cannot connect to the VM, confirm network routing, firewall rules, and that the destination SSH port is reachable from the runner.
- If using a bastion, validate that key forwarding and jump host configuration are correctly set in the SSH command.
