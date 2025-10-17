@echo off
REM Script to run the Backend API (Windows)
REM Usage: run-backend.bat [development|production]

SET MODE=%1
IF "%MODE%"=="" SET MODE=development

echo ========================================
echo Running Backend API in %MODE% mode
echo ========================================

cd /d "%~dp0..\Backend\WebApi"

IF "%MODE%"=="production" (
    echo Running in Production mode...
    dotnet run --configuration Release --launch-profile "https"
) ELSE (
    echo Running in Development mode...
    dotnet run --configuration Debug --launch-profile "http"
)

pause