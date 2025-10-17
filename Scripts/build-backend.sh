#!/bin/bash
# Script to build the Backend solution (Linux/Mac)
# Usage: ./build-backend.sh [Debug|Release]

CONFIG=${1:-Debug}

echo "========================================"
echo "Building Backend Solution ($CONFIG)"
echo "========================================"

cd "$(dirname "$0")/../Backend" || exit 1

echo "Restoring NuGet packages..."
dotnet restore LEI-SEM5-PI-2025-26-3DE-02.sln
if [ $? -ne 0 ]; then
    echo "[ERROR] Package restore failed!"
    exit 1
fi

echo ""
echo "Building solution..."
dotnet build LEI-SEM5-PI-2025-26-3DE-02.sln --configuration "$CONFIG" --no-restore
if [ $? -ne 0 ]; then
    echo "[ERROR] Build failed!"
    exit 1
fi

echo ""
echo "========================================"
echo "Build completed successfully!"
echo "========================================"

