# Backend Scripts

This folder contains utility scripts for running, building, testing, and managing the backend application on both Windows and Linux/Mac systems.

## Prerequisites

- [.NET 9.0 SDK](https://dotnet.microsoft.com/download/dotnet/9.0) installed
- SQL Server (LocalDB or full version) for database
- Entity Framework Core tools: `dotnet tool install --global dotnet-ef`

## Script Overview

### Windows Scripts (.bat)
| Script | Description |
|--------|-------------|
| `run-backend.bat` | Run the API in development or production mode |
| `build-backend.bat` | Build the entire solution |
| `test-backend.bat` | Run all tests with code coverage |
| `clean-backend.bat` | Clean build artifacts (bin/obj folders) |
| `db-migrate.bat` | Manage database migrations |
| `watch-backend.bat` | Run API with hot reload (auto-restart on code changes) |

### Linux/Mac Scripts (.sh)
| Script | Description |
|--------|-------------|
| `run-backend.sh` | Run the API in development or production mode |
| `build-backend.sh` | Build the entire solution |
| `test-backend.sh` | Run all tests with code coverage |
| `clean-backend.sh` | Clean build artifacts (bin/obj folders) |
| `db-migrate.sh` | Manage database migrations |
| `watch-backend.sh` | Run API with hot reload (auto-restart on code changes) |

## Usage Examples

### Windows

```batch
# Run backend in development mode (default)
run-backend.bat

# Run backend in production mode
run-backend.bat production

# Build solution in Debug mode (default)
build-backend.bat

# Build solution in Release mode
build-backend.bat Release

# Run tests
test-backend.bat

# Clean build artifacts
clean-backend.bat

# Run with hot reload (development)
watch-backend.bat

# Database migrations
db-migrate.bat list                    # List all migrations
db-migrate.bat add InitialCreate       # Create new migration
db-migrate.bat update                  # Apply migrations to database
db-migrate.bat remove                  # Remove last migration
```

### Linux/Mac

First, make scripts executable:
```bash
chmod +x *.sh
```

Then run:
```bash
# Run backend in development mode (default)
./run-backend.sh

# Run backend in production mode
./run-backend.sh production

# Build solution in Debug mode (default)
./build-backend.sh

# Build solution in Release mode
./build-backend.sh Release

# Run tests
./test-backend.sh

# Clean build artifacts
./clean-backend.sh

# Run with hot reload (development)
./watch-backend.sh

# Database migrations
./db-migrate.sh list                    # List all migrations
./db-migrate.sh add InitialCreate       # Create new migration
./db-migrate.sh update                  # Apply migrations to database
./db-migrate.sh remove                  # Remove last migration
```

## Quick Start

### First Time Setup

1. **Windows:**
   ```batch
   build-backend.bat
   db-migrate.bat update
   run-backend.bat
   ```

2. **Linux/Mac:**
   ```bash
   chmod +x *.sh
   ./build-backend.sh
   ./db-migrate.sh update
   ./run-backend.sh
   ```

### Development Workflow

For active development with automatic reload:

**Windows:** `watch-backend.bat`  
**Linux/Mac:** `./watch-backend.sh`

### API Endpoints

Once running, access:
- **HTTP:** http://localhost:5000
- **HTTPS:** https://localhost:5001
- **Swagger UI:** http://localhost:5000/swagger (if configured)
- **Scalar API Docs:** http://localhost:5000/scalar/v1 (configured in Program.cs)

## Database Configuration

Update the connection string in `Backend/WebApi/appsettings.json`:

```json
{
  "ConnectionStrings": {
    "DefaultConnection": "Server=localhost\\SQLExpress;Database=VesselTypeDb;Trusted_Connection=True;TrustServerCertificate=True;"
  }
}
```

For Linux/Mac with SQL Server, update to:
```json
{
  "ConnectionStrings": {
    "DefaultConnection": "Server=localhost;Database=VesselTypeDb;User Id=sa;Password=YourPassword;TrustServerCertificate=True;"
  }
}
```

## Testing

Test results and coverage reports are saved in:
- `Backend/**/TestResults/results.trx` - Test results
- `Backend/**/TestResults/**/coverage.*` - Coverage reports

## Troubleshooting

### Port Already in Use
If the default port (5000) is already in use, modify the launch profile in `Backend/WebApi/Properties/launchSettings.json`.

### Database Connection Issues
1. Ensure SQL Server is running
2. Verify connection string in `appsettings.json`
3. Check firewall settings

### Migration Issues
If migrations fail:
1. Ensure Entity Framework tools are installed: `dotnet tool install --global dotnet-ef`
2. Verify the connection string is correct
3. Check that the database server is accessible

### Permission Denied (Linux/Mac)
Make scripts executable: `chmod +x *.sh`

## CI/CD Integration

These scripts can be used in CI/CD pipelines. See `.github/workflows/backend-ci.yml` for automated build and test configuration.

## Support

For issues or questions, refer to:
- User Story documentation in `Docs/Sprint_A/`
- Domain model in `Docs/Sprint_A/global-artifacts/`
- C4 diagrams for architecture overview

