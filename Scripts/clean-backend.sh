#!/bin/bash
# Script to clean Backend build artifacts (Linux/Mac)
# Usage: ./clean-backend.sh

echo "========================================"
echo "Cleaning Backend Solution"
echo "========================================"

cd "$(dirname "$0")/../Backend" || exit 1

echo "Cleaning solution..."
dotnet clean LEI-SEM5-PI-2025-26-3DE-02.sln --configuration Debug
dotnet clean LEI-SEM5-PI-2025-26-3DE-02.sln --configuration Release

echo ""
echo "Removing bin and obj folders..."
find . -type d -name "bin" -o -type d -name "obj" | while read -r dir; do
    echo "Deleting $dir"
    rm -rf "$dir"
done

echo ""
echo "========================================"
echo "Clean completed successfully!"
echo "========================================"

