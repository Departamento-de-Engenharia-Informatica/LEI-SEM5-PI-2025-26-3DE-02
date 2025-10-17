#!/bin/bash
# Script to run Backend tests (Linux/Mac)
# Usage: ./test-backend.sh

echo "========================================"
echo "Running Backend Tests"
echo "========================================"

cd "$(dirname "$0")/../Backend" || exit 1

echo "Running tests with coverage..."
dotnet test LEI-SEM5-PI-2025-26-3DE-02.sln \
    --configuration Release \
    --verbosity normal \
    --logger "trx;LogFileName=results.trx" \
    --collect:"XPlat Code Coverage"

if [ $? -ne 0 ]; then
    echo "[ERROR] Tests failed!"
    exit 1
fi

echo ""
echo "========================================"
echo "Tests completed successfully!"
echo "========================================"

