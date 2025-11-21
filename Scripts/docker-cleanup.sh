#!/bin/bash
# Docker Cleanup Script
# This script removes unused Docker data to free up disk space

echo "Starting Docker cleanup..."

# Remove stopped containers
echo -e "\nRemoving stopped containers..."
docker container prune -f

# Remove unused images
echo -e "\nRemoving unused images..."
docker image prune -a -f

# Remove unused volumes
echo -e "\nRemoving unused volumes..."
docker volume prune -f

# Remove unused networks
echo -e "\nRemoving unused networks..."
docker network prune -f

# Remove build cache
echo -e "\nRemoving build cache..."
docker builder prune -a -f

# Show disk usage after cleanup
echo -e "\nDocker disk usage after cleanup:"
docker system df

echo -e "\nCleanup complete!"
