@echo off
REM Script to run database migrations (Windows)
REM Usage: db-migrate.bat [add|update|remove] [migration-name]

SET COMMAND=%1
SET MIGRATION_NAME=%2

echo ========================================
echo Database Migration Tool
echo ========================================

cd /d "%~dp0..\Backend\Infrastructure"

IF "%COMMAND%"=="" (
    echo Usage: db-migrate.bat [add^|update^|remove^|list] [migration-name]
    echo.
    echo Commands:
    echo   add [name]    - Create a new migration
    echo   update        - Apply pending migrations to database
    echo   remove        - Remove the last migration
    echo   list          - List all migrations
    pause
    exit /b 1
)

IF "%COMMAND%"=="add" (
    IF "%MIGRATION_NAME%"=="" (
        echo [ERROR] Migration name is required for 'add' command
        pause
        exit /b 1
    )
    echo Creating migration: %MIGRATION_NAME%
    dotnet ef migrations add %MIGRATION_NAME% --startup-project ..\WebApi\WebApi.csproj
) ELSE IF "%COMMAND%"=="update" (
    echo Applying migrations to database...
    dotnet ef database update --startup-project ..\WebApi\WebApi.csproj
) ELSE IF "%COMMAND%"=="remove" (
    echo Removing last migration...
    dotnet ef migrations remove --startup-project ..\WebApi\WebApi.csproj
) ELSE IF "%COMMAND%"=="list" (
    echo Listing migrations...
    dotnet ef migrations list --startup-project ..\WebApi\WebApi.csproj
) ELSE (
    echo [ERROR] Unknown command: %COMMAND%
    echo Valid commands: add, update, remove, list
    pause
    exit /b 1
)

IF ERRORLEVEL 1 (
    echo [ERROR] Migration command failed!
    pause
    exit /b 1
)

echo.
echo ========================================
echo Migration completed successfully!
echo ========================================
pause

