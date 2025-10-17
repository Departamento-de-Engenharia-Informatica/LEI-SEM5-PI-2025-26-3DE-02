@echo off
REM Script to build the Backend solution (Windows)
REM Usage: build-backend.bat [Debug|Release]

SET CONFIG=%1
IF "%CONFIG%"=="" SET CONFIG=Debug

echo ========================================
echo Building Backend Solution (%CONFIG%)
echo ========================================

cd /d "%~dp0..\Backend"

echo Restoring NuGet packages...
dotnet restore LEI-SEM5-PI-2025-26-3DE-02.sln
IF ERRORLEVEL 1 (
    echo [ERROR] Package restore failed!
    pause
    exit /b 1
)

echo.
echo Building solution...
dotnet build LEI-SEM5-PI-2025-26-3DE-02.sln --configuration %CONFIG% --no-restore
IF ERRORLEVEL 1 (
    echo [ERROR] Build failed!
    pause
    exit /b 1
)

echo.
echo ========================================
echo Build completed successfully!
echo ========================================
pause

