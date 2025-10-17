#!/bin/bash
# Script to run the Backend API (Linux/Mac)
# Usage: ./run-backend.sh [development|production]

MODE=${1:-development}

echo "========================================"
echo "Running Backend API in $MODE mode"
echo "========================================"

cd "$(dirname "$0")/../Backend/WebApi" || exit 1

if [ "$MODE" = "production" ]; then
    echo "Running in Production mode..."
    dotnet run --configuration Release --launch-profile "https"
else
    echo "Running in Development mode..."
    dotnet run --configuration Debug --launch-profile "http"
fi

