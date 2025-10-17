#!/bin/bash
# Script to run database migrations (Linux/Mac)
# Usage: ./db-migrate.sh [add|update|remove|list] [migration-name]

COMMAND=$1
MIGRATION_NAME=$2

echo "========================================"
echo "Database Migration Tool"
echo "========================================"

cd "$(dirname "$0")/../Backend/Infrastructure" || exit 1

if [ -z "$COMMAND" ]; then
    echo "Usage: ./db-migrate.sh [add|update|remove|list] [migration-name]"
    echo ""
    echo "Commands:"
    echo "  add [name]    - Create a new migration"
    echo "  update        - Apply pending migrations to database"
    echo "  remove        - Remove the last migration"
    echo "  list          - List all migrations"
    exit 1
fi

case "$COMMAND" in
    add)
        if [ -z "$MIGRATION_NAME" ]; then
            echo "[ERROR] Migration name is required for 'add' command"
            exit 1
        fi
        echo "Creating migration: $MIGRATION_NAME"
        dotnet ef migrations add "$MIGRATION_NAME" --startup-project ../WebApi/WebApi.csproj
        ;;
    update)
        echo "Applying migrations to database..."
        dotnet ef database update --startup-project ../WebApi/WebApi.csproj
        ;;
    remove)
        echo "Removing last migration..."
        dotnet ef migrations remove --startup-project ../WebApi/WebApi.csproj
        ;;
    list)
        echo "Listing migrations..."
        dotnet ef migrations list --startup-project ../WebApi/WebApi.csproj
        ;;
    *)
        echo "[ERROR] Unknown command: $COMMAND"
        echo "Valid commands: add, update, remove, list"
        exit 1
        ;;
esac

if [ $? -ne 0 ]; then
    echo "[ERROR] Migration command failed!"
    exit 1
fi

echo ""
echo "========================================"
echo "Migration completed successfully!"
echo "========================================"

