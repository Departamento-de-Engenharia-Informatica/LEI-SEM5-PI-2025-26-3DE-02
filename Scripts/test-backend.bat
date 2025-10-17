@echo off
REM Script to run Backend tests (Windows)
REM Usage: test-backend.bat

echo ========================================
echo Running Backend Tests
echo ========================================

cd /d "%~dp0..\Backend"

echo Running tests with coverage...
dotnet test LEI-SEM5-PI-2025-26-3DE-02.sln ^
    --configuration Release ^
    --verbosity normal ^
    --logger "trx;LogFileName=results.trx" ^
    --collect:"XPlat Code Coverage"

IF ERRORLEVEL 1 (
    echo [ERROR] Tests failed!
    pause
    exit /b 1
)

echo.
echo ========================================
echo Tests completed successfully!
echo ========================================
pause

