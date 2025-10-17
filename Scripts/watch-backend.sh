#!/bin/bash
# Script to run the Backend API with hot reload (Linux/Mac)
# Usage: ./watch-backend.sh

echo "========================================"
echo "Running Backend API with Hot Reload"
echo "========================================"

cd "$(dirname "$0")/../Backend/WebApi" || exit 1

echo "Starting dotnet watch..."
echo "Changes to code will automatically reload the application."
echo "Press Ctrl+C to stop."
echo ""

dotnet watch run --configuration Debug --launch-profile "http"

