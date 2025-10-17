@echo off
REM Script to run the Backend API with hot reload (Windows)
REM Usage: watch-backend.bat

echo ========================================
echo Running Backend API with Hot Reload
echo ========================================

cd /d "%~dp0..\Backend\WebApi"

echo Starting dotnet watch...
echo Changes to code will automatically reload the application.
echo Press Ctrl+C to stop.
echo.

dotnet watch run --configuration Debug --launch-profile "http"

pause

