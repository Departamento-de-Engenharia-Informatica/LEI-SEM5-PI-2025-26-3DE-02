@echo off
REM Script to clean Backend build artifacts (Windows)
REM Usage: clean-backend.bat

echo ========================================
echo Cleaning Backend Solution
echo ========================================

cd /d "%~dp0..\Backend"

echo Cleaning solution...
dotnet clean LEI-SEM5-PI-2025-26-3DE-02.sln --configuration Debug
dotnet clean LEI-SEM5-PI-2025-26-3DE-02.sln --configuration Release

echo.
echo Removing bin and obj folders...
FOR /D /R %%G IN (bin obj) DO (
    IF EXIST "%%G" (
        echo Deleting %%G
        rmdir /S /Q "%%G"
    )
)

echo.
echo ========================================
echo Clean completed successfully!
echo ========================================
pause

