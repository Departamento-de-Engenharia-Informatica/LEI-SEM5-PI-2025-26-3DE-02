# User Story 2.2.4 – Storage Area Management

## Overview

- **As a** Port Authority Officer
- **I want** to register and update Storage Areas
- **So that** loading/unloading and storage operations can be correctly assigned to appropriate locations in the port.

## Description

This user story focuses on the management of **Storage Areas** within the Port Management System.  
The goal is to maintain an up-to-date record of storage locations (yards and warehouses), their capacities, occupancy levels, and associations with docks, ensuring efficient allocation of cargo handling and storage operations.

## Acceptance Criteria / Comments

- Each storage area must include key attributes such as type (yard/warehouse), location, maximum capacity (TEU), current occupancy (TEU), and dock associations.

- The system must validate that current occupancy never exceeds maximum capacity.

- Storage areas can either serve all docks (`servesAllDocks = true`) or be associated with specific docks.

- When `servesAllDocks` is false, at least one associated dock must be provided.

- Distance information between storage areas and docks can be maintained for optimization purposes.

- Storage areas must be searchable by location or type.

- Updates to storage area capacity must enforce the constraint: `currentOccupancy ≤ maxCapacity`.

## Dependencies/References

- This requirement is directly related to **US 2.2.3 (Dock Management)**, since storage areas are associated with docks.
- It also relates to **Cargo Handling Operations** and **Resource Planning**, as storage areas determine where containers can be placed during (un)loading operations.
- The system enforces capacity constraints to prevent overbooking of storage space.

## Analysis

The Storage Area module implements complete registration and update workflows with capacity validation and dock association management. The implementation follows Domain-Driven Design principles with clear separation between domain logic, application services, and infrastructure concerns.

## Main API Endpoints

- `GET /api/storage-areas` — List all storage areas
- `GET /api/storage-areas?location={loc}&type={type}` — Search storage areas by location and/or type
- `GET /api/storage-areas/{id}` — Get details of a specific storage area by ID
- `POST /api/storage-areas` — Register a new storage area
- `PUT /api/storage-areas/{id}` — Update an existing storage area

## StorageArea Model

| Field               | Type                     | Validation                                                          |
| ------------------- | ------------------------ | ------------------------------------------------------------------- |
| Id                  | Guid                     | Auto-generated unique identifier                                    |
| Type                | StorageAreaType (enum)   | Required, YARD or WAREHOUSE                                         |
| Location            | string                   | Required, max 200 characters                                        |
| MaxCapacityTEU      | int                      | Required, must be greater than zero                                 |
| CurrentOccupancyTEU | int                      | Required, cannot be negative, cannot exceed MaxCapacityTEU          |
| ServesAllDocks      | bool                     | Default true, if false AssociatedDocks must not be empty            |
| AssociatedDocks     | List<int>                | List of dock IDs, required when ServesAllDocks = false              |
| DistanceToDock      | Dictionary<int, double>  | Optional, maps dock ID to distance in meters                        |

## StorageAreaType Enum

- `YARD` - Open outdoor storage area for containers
- `WAREHOUSE` - Covered indoor storage facility

## Validation Rules

- All required fields must be provided when creating or updating a storage area.
- Location cannot be empty or whitespace.
- Maximum capacity must be greater than zero.
- Current occupancy cannot be negative.
- Current occupancy cannot exceed maximum capacity (enforced at domain level).
- When `servesAllDocks` is false, at least one dock ID must be provided in `associatedDocks`.
- All dock IDs referenced in `associatedDocks` and `distanceToDock` must exist in the system (validated by service layer).
- Distance values in `distanceToDock` should be positive numbers.

## Example Request (Register)

```json
POST /api/storage-areas
{
  "type": "YARD",
  "location": "North Yard A",
  "maxCapacityTEU": 5000,
  "currentOccupancyTEU": 1200,
  "servesAllDocks": false,
  "associatedDocks": [1, 2, 3],
  "distanceToDock": {
    "1": 150.5,
    "2": 200.0,
    "3": 180.75
  }
}
```

## Example Response (Success)

```json
201 Created
Location: /api/storage-areas/{guid}
{
  "id": "3fa85f64-5717-4562-b3fc-2c963f66afa6",
  "type": "YARD",
  "location": "North Yard A",
  "maxCapacityTEU": 5000,
  "currentOccupancyTEU": 1200,
  "servesAllDocks": false,
  "associatedDocks": [1, 2, 3],
  "distanceToDock": {
    "1": 150.5,
    "2": 200.0,
    "3": 180.75
  }
}
```

## Example Request (Update)

```json
PUT /api/storage-areas/3fa85f64-5717-4562-b3fc-2c963f66afa6
{
  "type": "YARD",
  "location": "North Yard A - Extended",
  "maxCapacityTEU": 6000,
  "currentOccupancyTEU": 1200,
  "servesAllDocks": false,
  "associatedDocks": [1, 2, 3, 4],
  "distanceToDock": {
    "1": 150.5,
    "2": 200.0,
    "3": 180.75,
    "4": 220.0
  }
}
```

## Example Response (Update Success)

```json
200 OK
{
  "message": "Storage area updated successfully"
}
```

## Example Request (Search)

```
GET /api/storage-areas?location=North&type=YARD
```

## Technical Implementation

### Technology Stack

- **Backend Framework**: ASP.NET Core Web API (.NET 6+)
- **Database**: SQL Server (via Entity Framework Core)
- **Architecture Pattern**: Domain-Driven Design (DDD) with Clean Architecture
- **Persistence**: Repository Pattern with Unit of Work

### Module Structure

```
Backend/
├── Domain/StorageArea/
│   ├── StorageArea.cs (Aggregate Root)
│   ├── StorageAreaId.cs (Value Object)
│   ├── StorageAreaType.cs (Enum)
│   ├── IStorageAreaRepository.cs (Interface)
│   └── StorageAreaNotFoundException.cs (Exception)
├── Application/StorageArea/
│   ├── StorageAreaService.cs (Application Service)
│   ├── IStorageAreaService.cs (Interface)
│   └── Dtos/
│       ├── CreateStorageAreaDto.cs
│       ├── UpdateStorageAreaDto.cs
│       └── StorageAreaDto.cs
├── Infrastructure/StorageArea/
│   ├── StorageAreaRepository.cs (Repository Implementation)
│   └── StorageAreaConfiguration.cs (EF Core Configuration)
└── WebApi/Controllers/
    └── StorageAreaController.cs (REST API Controller)
```

### Key Components

1. **StorageArea (Aggregate Root)**: Core domain entity with business logic for registration, updates, and capacity management.

2. **StorageAreaService**: Orchestrates business operations, validates dock associations, and coordinates with repositories.

3. **StorageAreaRepository**: Handles persistence, retrieval, and search operations with dock validation.

4. **StorageAreaController**: REST API endpoints with proper HTTP verbs and status codes.

### Business Rules (Domain Layer)

- Storage area capacity validation is enforced at domain level (in StorageArea entity)
- Occupancy updates are controlled through dedicated `UpdateOccupancy` method
- All business constraints are checked before state changes
- Dock association validation is performed by the service layer before persistence
- Type and location changes are allowed through the `Update` method

### Capacity Management

The system enforces strict capacity control to prevent overbooking:
- Current occupancy cannot be negative
- Current occupancy cannot exceed maximum capacity
- Both constraints are checked during creation, updates, and occupancy changes
- Validation occurs at the domain level (entity) for consistency

### Dock Association

Storage areas can be configured to serve:
1. **All Docks** (`servesAllDocks = true`): Storage area is available for all port docks
2. **Specific Docks** (`servesAllDocks = false`): Storage area only serves designated docks

When specific dock association is used:
- At least one dock must be specified
- All referenced dock IDs must exist (validated by service layer)
- Distance information can be provided for route optimization

## Architectural Documentation Structure

This documentation follows the **C4 Model** with 4 progressive levels of detail:

### Level 1 - System Context
- **Logical View**: Shows the Port Management System with external actors (Port Authority Officer, Database, IAM Provider)
- **Process View**: High-level system sequence diagrams for register and update operations
- **Scenario View**: Use case diagram showing Port Authority Officer interactions

### Level 2 - Container Level
- **Implementation View**: Package structure showing Web Application, API, and Database containers
- **Logical View**: Container architecture with technology choices (ASP.NET Core, SQL Server)
- **Process View**: Sequence diagrams showing interactions between containers
- **Scenario View**: Use case diagram at container level

### Level 3 - Component Level
- **Implementation View**: Detailed package/namespace structure
- **Logical View**: Component relationships (Controller → Service → Repository → Database)
- **Physical View**: Deployment diagram showing how components are deployed
- **Process View**: Detailed sequence diagrams showing component interactions

### Level 4 - Code Level
- **Implementation View**: Complete class diagram with all classes, interfaces, and relationships
- **Logical View**: Detailed component diagram showing dependencies
- **Physical View**: Database schema and infrastructure configuration
- **Process View**: Detailed sequence diagrams with method calls and data flow

## How to Read the Diagrams

- **`.puml` files**: PlantUML source files that can be rendered using PlantUML tools or VS Code extensions
- **`svg/` folders**: Pre-rendered SVG images for quick viewing (generated on demand)
- Follow the progression: Level 1 → Level 2 → Level 3 → Level 4 for increasing detail
- Each level builds upon the previous, zooming into implementation specifics

## Notes

- This documentation was generated based on the actual implemented code in the LEI-SEM5-PI-2025-26-3DE-02 project
- All class names, method signatures, and relationships reflect the real implementation
- The diagrams maintain consistency with the Domain-Driven Design approach used throughout the project
- Capacity validation provides operational safety and prevents storage overbooking
- Dock association enables flexible storage allocation strategies
