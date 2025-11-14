#!/bin/bash
set -e

LOG_DIR="/var/log/deployments/test-results"
mkdir -p "$LOG_DIR" 2>/dev/null || LOG_DIR="/tmp/deployments/test-results" && mkdir -p "$LOG_DIR"

echo "[$(date)] Running tests..." | tee -a "$LOG_DIR/tests.log"

# Get the script directory (where this script is located)
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
# PROJECT_ROOT is one level up from Scripts folder
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"

# Run Backend Tests (solution)
echo "[$(date)] Running backend tests..." | tee -a "$LOG_DIR/tests.log"
cd "$PROJECT_ROOT/Backend"
dotnet test LEI-SEM5-PI-2025-26-3DE-02.sln \
    --configuration Release \
    --verbosity normal \
    --logger "trx;LogFileName=$LOG_DIR/backend-tests.trx" \
    --collect:"XPlat Code Coverage" || echo "[WARNING] Some backend tests failed"

# Optionally run tests for SchedulingService if separate tests exist
if [ -d "$PROJECT_ROOT/Backend/SchedulingService/tests" ]; then
    echo "[$(date)] Running SchedulingService tests..." | tee -a "$LOG_DIR/tests.log"
    dotnet test ./SchedulingService/tests -c Release --logger "trx;LogFileName=$LOG_DIR/scheduling-tests.trx" || echo "[WARNING] SchedulingService tests failed"
fi

# Run Frontend Tests (if configured)
echo "[$(date)] Running frontend tests..." | tee -a "$LOG_DIR/tests.log"
cd "$PROJECT_ROOT/frontend"
export NODE_OPTIONS="--max-old-space-size=4096"
if grep -q '"test"' package.json; then
    npm test -- --ci --reporter=junit --outputFile="$LOG_DIR/frontend-tests.xml" || echo "[WARNING] Frontend tests not configured or failed"
else
    echo "[WARNING] No test script found in frontend/package.json - skipping frontend tests" | tee -a "$LOG_DIR/tests.log"
fi

echo "[$(date)] Tests completed!" | tee -a "$LOG_DIR/tests.log"
echo "Test results saved to: $LOG_DIR"