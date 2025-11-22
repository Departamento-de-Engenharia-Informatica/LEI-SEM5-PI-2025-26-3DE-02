# Docker Cleanup Script
# This script removes unused Docker data to free up disk space

Write-Host "Starting Docker cleanup..." -ForegroundColor Cyan

# Remove stopped containers
Write-Host "`nRemoving stopped containers..." -ForegroundColor Yellow
docker container prune -f

# Remove unused images
Write-Host "`nRemoving unused images..." -ForegroundColor Yellow
docker image prune -a -f

# Remove unused volumes
Write-Host "`nRemoving unused volumes..." -ForegroundColor Yellow
docker volume prune -f

# Remove unused networks
Write-Host "`nRemoving unused networks..." -ForegroundColor Yellow
docker network prune -f

# Remove build cache
Write-Host "`nRemoving build cache..." -ForegroundColor Yellow
docker builder prune -a -f

# Show disk usage after cleanup
Write-Host "`nDocker disk usage after cleanup:" -ForegroundColor Green
docker system df

Write-Host "`nCleanup complete!" -ForegroundColor Green
