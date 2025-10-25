# US 2.2.3 — Dock Management

## 1. Context

A Port Authority Officer needs to manage the physical infrastructure of the port by defining and maintaining dock records with their operational characteristics and physical dimensions. Docks are critical infrastructure elements that determine which vessels can berth at the port and where they can be positioned.

This user story covers the process of **registering, updating, searching, and retrieving docks** by an authorized **Port Authority Officer**. Each dock defines crucial operational parameters such as location (terminal, berth, coordinates), physical characteristics (length, depth, maximum draft), number of Ship-to-Shore (STS) cranes, and the vessel types that are compatible with its infrastructure.

The system ensures that all docks adhere to realistic port infrastructure standards and physical constraints. It validates that only compatible vessel types can be assigned to docks, preventing the assignment of vessels whose physical dimensions exceed the dock's capacity.

### 1.1 List of Issues

**Analysis:**

- Identify entities, value objects and validation rules for dock definition.
- Define realistic port infrastructure constraints and dock dimensions.
- Establish domain model following DDD principles.
- Define aggregate boundaries and business rules for vessel type compatibility.

**Design:**

- Define service and repository API for CRUD operations and search functionality.
- Model the flows and components in C4+1 diagrams (4 levels with multiple views).
- Design domain model with proper encapsulation of business logic.
- Ensure validation logic is centralized in domain entities and value objects.

**Implementation:**

- Implement `DockService` with Register, Read, Update, and Search operations.
- Implement `Dock` aggregate root with business logic and invariants.
- Implement value object `DockLocation` for encapsulation of location data.
- Persist via `DocksRepository` and `UnitOfWork`.
- Expose REST API endpoints via `DockController`.

**Test:**

- Validate register success with proper data.
- Validate all field requirements and constraints.
- Test vessel type compatibility validation with dock dimensions.
- Test realistic dimension validations (length, depth, draft).
- Test search and filter functionality (by name, location, vessel type).
- Test duplicate name/location prevention.
- Test update operations with conflict detection.

---

## 2. Client Clarifications

- All docks must have unique names and unique locations (terminal + berth combination) to prevent confusion.
- Physical characteristics validation ensures vessel types assigned to a dock are physically compatible (vessel dimensions do not exceed dock capacity).
- Location is defined by terminal, berth, and 3D coordinates (X, Y, Z) for precise positioning and visualization.
- Docks are referenced when planning vessel visits and assigning vessels to berths during port operations.

---

## 3. Requirements

**As a** Port Authority Officer  
**I want** to register and update docks  
**So that** the system accurately reflects the docking capacity of the port.

### Acceptance Criteria

- A dock record must include a unique identifier, name/number, location within the port (terminal, berth, and coordinates), and physical characteristics (length, depth, max draft).
- The dock must specify the number of Ship-to-Shore (STS) cranes available for cargo operations.
- The officer must specify the vessel types allowed to berth there.
- The system must validate that all assigned vessel types are physically compatible with the dock's dimensions.
- Docks must be searchable and filterable by name, location (terminal/berth), and allowed vessel type.
- The system must prevent duplicate docks with the same name or same location (terminal + berth).
- All validation errors must return clear, actionable error messages.

### Dependencies / References

- **US 2.2.1 – Vessel Types Management:** Docks must reference valid vessel types when specifying allowed vessels.
- **Future US – Vessel Visit Management:** Docks will be assigned to vessels during vessel visit scheduling and port operations.
- **System Description, Section 3.1.2 (Port Infrastructure):** Defines the importance of docks in port operations, including berthing capacity, crane availability, and vessel compatibility.

---

## 4. Analysis

### 4.1 Domain Model

**Entities:**

- `Dock` (Aggregate Root) - Manages dock registration with physical characteristics and allowed vessel types.

**Value Objects:**

- `DockLocation` - Encapsulates location data (Terminal, Berth, X, Y, Z coordinates) with validation.

**Services:**

- `DockService` (Application Layer) - Orchestrates use cases and validates business rules.
- `IDockService` - Service interface.

**Repositories:**

- `IDocksRepository` (Domain Layer) - Persistence contract.
- `DocksRepository` (Infrastructure Layer) - EF Core implementation.

**DTOs:**

- `CreateDockDto` - Input for registering docks.
- `UpdateDockDto` - Input for updating docks.
- `DockDto` - Output representation of docks.

**Persistence:**

- `ApplicationDbContext` - EF Core DbContext with DbSet for Docks.
- `UnitOfWork` - Manages database transactions.

### 4.2 Business Rules

**Domain-Level Validations (enforced by aggregate):**

1. `Name` is mandatory and cannot be empty or whitespace.
2. `Location` is mandatory and must contain valid Terminal, Berth, and coordinates (X, Y, Z).
3. `Length`, `Depth`, and `MaxDraft` must all be positive numbers (in meters).
4. `NumberOfSTSCranes` must be a positive integer.
5. **Vessel Type Compatibility Validation:**
   - For each vessel type in `AllowedVesselTypes`, the system validates:
     - Vessel Length ≤ Dock Length
     - Vessel Beam ≤ Dock Depth
     - Vessel Draft ≤ Dock MaxDraft
   - If any vessel type exceeds the dock's physical constraints, the system throws an exception with detailed incompatibility reasons.
6. Location (Terminal, Berth, X, Y, Z) is encapsulated as an immutable value object.

**Service-Level Validations:**

- When registering a dock, the system must check that no existing dock has the same `Name` or same `Location` (Terminal + Berth combination).
- When updating a dock, the system must check that no other dock (excluding the current one) has the same `Name` or same `Location`.
- When specifying allowed vessel types, the system must verify that all referenced vessel type IDs exist in the database.
- Search queries are case-insensitive and match partial strings in `Name`, `Terminal`, and `Berth` fields.
- Filtering by vessel type returns only docks that include the specified vessel type in their allowed list.

---

## 5. Design

### 5.1 Realization

The implementation follows a layered DDD architecture:

**DockController** (WebApi)  
↓ calls  
**DockService** (Application)  
↓ uses  
**DocksRepository** (Infrastructure)  
↓ persists  
**Dock Aggregate** (Domain)  
↓ stored in  
**ApplicationDbContext** + **UnitOfWork** (Infrastructure)

### 5.2 Architecture Overview

This feature belongs to the **Port Management System backend**, implemented in ASP.NET Core and C#. The architecture follows **Domain-Driven Design (DDD)** principles with a layered approach:

- **Domain Layer:** Contains the `Dock` aggregate root with encapsulated business logic, value object (`DockLocation`), and the repository interface (`IDocksRepository`).
- **Application Layer:** `DockService` orchestrates use cases, validates cross-cutting concerns, and maps between domain models and DTOs.
- **Infrastructure Layer:** `DocksRepository` handles persistence using Entity Framework Core with eager loading of allowed vessel types.
- **API Layer:** `DockController` exposes RESTful endpoints for dock management.

### 5.3 C4+1 Model Documentation

The system architecture is documented using the **C4+1 model** across 4 levels of abstraction, each with multiple views:

#### **Level 1 - Context (System Level)**

High-level view showing the system as a black box and its interactions with external actors.

- **Logical View:** `Docs/Sprint_A/US2.2.3/level-1/logical-view/svg/components.svg`  
  Shows the Port Management System and its relationship with external systems and actors (Port Authority Officer).

- **Scenario View:** `Docs/Sprint_A/US2.2.3/level-1/scenario-view/svg/use-case.svg`  
  Shows use cases: Register Dock, Update Dock, Search Docks.

- **Process View:**
  - Register: `Docs/Sprint_A/US2.2.3/level-1/process-view/svg/ssd-register.svg`
  - Update: `Docs/Sprint_A/US2.2.3/level-1/process-view/svg/ssd-update.svg`
  - Search: `Docs/Sprint_A/US2.2.3/level-1/process-view/svg/ssd-search.svg`

#### **Level 2 - Container (Application Level)**

Shows the main containers (applications) and their technologies.

- **Logical View:** `Docs/Sprint_A/US2.2.3/level-2/logical-view/svg/components.svg`  
  Shows Web Application, API Application, and Database containers.

- **Implementation View:** `Docs/Sprint_A/US2.2.3/level-2/implementation-view/svg/packages.svg`  
  Shows package structure: Domain, Application, Infrastructure, WebApi.

- **Scenario View:** `Docs/Sprint_A/US2.2.3/level-2/scenario-view/svg/use-case.svg`  
  Shows use cases organized by container.

- **Process View:**
  - Register: `Docs/Sprint_A/US2.2.3/level-2/process-view/svg/ssd-register.svg`
  - Update: `Docs/Sprint_A/US2.2.3/level-2/process-view/svg/ssd-update.svg`
  - Search: `Docs/Sprint_A/US2.2.3/level-2/process-view/svg/ssd-search.svg`

#### **Level 3 - Component (Module Level)**

Shows the main components within each container.

- **Logical View:** `Docs/Sprint_A/US2.2.3/level-3/logical-view/svg/components.svg`  
  Shows DockController, DockService, DocksRepository, and Domain components.

- **Implementation View:** `Docs/Sprint_A/US2.2.3/level-3/implementation-view/svg/packages.svg`  
  Shows packages with main classes: Dock, DockLocation, IDocksRepository.

- **Physical View:** `Docs/Sprint_A/US2.2.3/level-3/physical-view/svg/deployment.svg`  
  Shows deployment on Web Server, Application Server, and Database Server.

- **Process View:**
  - Register: `Docs/Sprint_A/US2.2.3/level-3/process-view/svg/ssd-register.svg`
  - Update: `Docs/Sprint_A/US2.2.3/level-3/process-view/svg/ssd-update.svg`
  - Search: `Docs/Sprint_A/US2.2.3/level-3/process-view/svg/ssd-search.svg`

#### **Level 4 - Code (Class Level)**

Shows detailed class structure with attributes, methods, and relationships.

- **Logical View:** `Docs/Sprint_A/US2.2.3/level-4/logical-view/svg/components.svg`  
  Shows detailed component diagram with responsibilities.

- **Implementation View:** `Docs/Sprint_A/US2.2.3/level-4/implementation-view/svg/classes.svg`  
  Shows complete class diagram with all attributes, methods, and relationships:

  - `Dock` aggregate root with Update method and ValidateVesselTypeCompatibility
  - `DockLocation` value object (Terminal, Berth, X, Y, Z)
  - `DockService` with CRUD operations
  - `DocksRepository` with search functionality
  - `DockController` REST endpoints
  - Relationship with `VesselType` entity (many-to-many)

- **Physical View:** `Docs/Sprint_A/US2.2.3/level-4/physical-view/svg/deployment.svg`  
  Shows detailed infrastructure with DLLs (WebApi.dll, Application.dll, Infrastructure.dll, Domain.dll) and database tables.

- **Process View:**
  - Register: `Docs/Sprint_A/US2.2.3/level-4/process-view/svg/sd-register.svg`
  - Update: `Docs/Sprint_A/US2.2.3/level-4/process-view/svg/sd-update.svg`
  - Search: `Docs/Sprint_A/US2.2.3/level-4/process-view/svg/sd-search.svg`

### 5.4 Applied Patterns

- **DDD Aggregate Pattern:** `Dock` is the aggregate root that ensures consistency and enforces invariants including vessel compatibility.
- **Repository Pattern:** Abstracts data persistence with `IDocksRepository`.
- **Unit of Work Pattern:** Manages database transactions and ensures atomicity.
- **Value Object Pattern:** Encapsulates validation logic and immutability (`DockLocation`).
- **DTO Pattern:** Separates API contracts from domain models.
- **Service Layer Pattern:** Orchestrates business operations and cross-aggregate validations.
- **Dependency Injection:** Loose coupling between layers.
- **Eager Loading:** Repository loads related vessel types to avoid N+1 query problems.

### 5.5 Data Model

#### Dock (Dock)

| Field                | Type                | Validation & Comments                                                        |
| -------------------- | ------------------- | ---------------------------------------------------------------------------- |
| `Id`                 | int                 | Auto-generated; primary key                                                  |
| `Name`               | string              | Required; must not be empty or whitespace; must be unique; max 100 chars     |
| `Location`           | DockLocation (VO)   | Required; encapsulates Terminal, Berth, X, Y, Z                              |
| `Length`             | double              | Required; must be positive (> 0); measured in meters                         |
| `Depth`              | double              | Required; must be positive (> 0); measured in meters                         |
| `MaxDraft`           | double              | Required; must be positive (> 0); measured in meters                         |
| `NumberOfSTSCranes`  | int                 | Required; must be positive (> 0); number of Ship-to-Shore cranes             |
| `AllowedVesselTypes` | List\<VesselType\>  | Optional; list of vessel types compatible with dock; validated for dimensions |

#### Dock Location (Value Object)

| Field      | Type   | Validation & Comments                                   |
| ---------- | ------ | ------------------------------------------------------- |
| `Terminal` | string | Required; max 100 characters; part of unique location   |
| `Berth`    | string | Required; max 100 characters; part of unique location   |
| `X`        | double | Required; 3D coordinate for precise dock positioning    |
| `Y`        | double | Required; 3D coordinate for precise dock positioning    |
| `Z`        | double | Required; 3D coordinate for precise dock positioning    |

### 5.6 API Endpoints

| Method | Endpoint                                  | Description                                                                     |
| ------ | ----------------------------------------- | ------------------------------------------------------------------------------- |
| `GET`  | `/api/dock`                               | List all docks                                                                  |
| `GET`  | `/api/dock/{id}`                          | Retrieve a specific dock by ID                                                  |
| `GET`  | `/api/dock/search?nameOrLocation=...`     | Search and filter docks by name, terminal, or berth (case-insensitive partial)  |
| `GET`  | `/api/dock/search?vesselTypeId=...`       | Filter docks by allowed vessel type (returns docks that can accommodate it)     |
| `POST` | `/api/dock`                               | Register a new dock                                                             |
| `PUT`  | `/api/dock/{id}`                          | Update an existing dock                                                         |

### 5.7 Example Request (Register)

```json
POST /api/dock
{
  "name": "Dock A1",
  "terminal": "North Terminal",
  "berth": "Berth 1",
  "length": 350.0,
  "depth": 50.0,
  "maxDraft": 15.0,
  "numberOfSTSCranes": 4,
  "x": 100.0,
  "y": 200.0,
  "z": 0.0,
  "allowedVesselTypeIds": [1, 2]
}
```

### 5.8 Example Response (Register Success)

```json
201 Created
Location: /api/dock/1
{
  "id": 1,
  "name": "Dock A1",
  "location": {
    "terminal": "North Terminal",
    "berth": "Berth 1",
    "x": 100.0,
    "y": 200.0,
    "z": 0.0
  },
  "length": 350.0,
  "depth": 50.0,
  "maxDraft": 15.0,
  "numberOfSTSCranes": 4,
  "allowedVesselTypes": [
    {
      "id": 1,
      "name": "Container Ship",
      "description": "Vessel designed to carry containers.",
      "capacity": 5000,
      "dimensions": {
        "maxNumberOfRows": 20,
        "maxNumberOfBays": 10,
        "maxNumberOfTiers": 8
      },
      "measurements": {
        "length": 300.0,
        "beam": 45.0,
        "draft": 15.0
      }
    },
    {
      "id": 2,
      "name": "Feeder",
      "description": "Small container vessel for regional routes.",
      "capacity": 2000,
      "dimensions": {
        "maxNumberOfRows": 12,
        "maxNumberOfBays": 6,
        "maxNumberOfTiers": 6
      },
      "measurements": {
        "length": 180.0,
        "beam": 30.0,
        "draft": 10.0
      }
    }
  ]
}
```

### 5.9 Example Request (Get All)

```json
GET /api/dock
```

### 5.10 Example Response (Get All)

```json
200 OK
[
  {
    "id": 1,
    "name": "Dock A1",
    "location": {
      "terminal": "North Terminal",
      "berth": "Berth 1",
      "x": 100.0,
      "y": 200.0,
      "z": 0.0
    },
    "length": 350.0,
    "depth": 50.0,
    "maxDraft": 15.0,
    "numberOfSTSCranes": 4,
    "allowedVesselTypes": []
  },
  {
    "id": 2,
    "name": "Dock A2",
    "location": {
      "terminal": "North Terminal",
      "berth": "Berth 2",
      "x": 150.0,
      "y": 250.0,
      "z": 0.0
    },
    "length": 400.0,
    "depth": 55.0,
    "maxDraft": 18.0,
    "numberOfSTSCranes": 5,
    "allowedVesselTypes": []
  }
]
```

### 5.11 Example Request (Get by Id)

```json
GET /api/dock/1
```

### 5.12 Example Response (Get by Id)

```json
200 OK
{
  "id": 1,
  "name": "Dock A1",
  "location": {
    "terminal": "North Terminal",
    "berth": "Berth 1",
    "x": 100.0,
    "y": 200.0,
    "z": 0.0
  },
  "length": 350.0,
  "depth": 50.0,
  "maxDraft": 15.0,
  "numberOfSTSCranes": 4,
  "allowedVesselTypes": [
    {
      "id": 1,
      "name": "Container Ship",
      "description": "Vessel designed to carry containers.",
      "capacity": 5000,
      "dimensions": {
        "maxNumberOfRows": 20,
        "maxNumberOfBays": 10,
        "maxNumberOfTiers": 8
      },
      "measurements": {
        "length": 300.0,
        "beam": 45.0,
        "draft": 15.0
      }
    }
  ]
}
```

### 5.13 Example Request (Search by Name/Location)

```json
GET /api/dock/search?nameOrLocation=north
```

### 5.14 Example Response (Search)

```json
200 OK
[
  {
    "id": 1,
    "name": "Dock A1",
    "location": {
      "terminal": "North Terminal",
      "berth": "Berth 1",
      "x": 100.0,
      "y": 200.0,
      "z": 0.0
    },
    "length": 350.0,
    "depth": 50.0,
    "maxDraft": 15.0,
    "numberOfSTSCranes": 4,
    "allowedVesselTypes": []
  },
  {
    "id": 2,
    "name": "Dock A2",
    "location": {
      "terminal": "North Terminal",
      "berth": "Berth 2",
      "x": 150.0,
      "y": 250.0,
      "z": 0.0
    },
    "length": 400.0,
    "depth": 55.0,
    "maxDraft": 18.0,
    "numberOfSTSCranes": 5,
    "allowedVesselTypes": []
  }
]
```

### 5.15 Example Request (Filter by Vessel Type)

```json
GET /api/dock/search?vesselTypeId=1
```

### 5.16 Example Response (Filter by Vessel Type)

```json
200 OK
[
  {
    "id": 1,
    "name": "Dock A1",
    "location": {
      "terminal": "North Terminal",
      "berth": "Berth 1",
      "x": 100.0,
      "y": 200.0,
      "z": 0.0
    },
    "length": 350.0,
    "depth": 50.0,
    "maxDraft": 15.0,
    "numberOfSTSCranes": 4,
    "allowedVesselTypes": [
      {
        "id": 1,
        "name": "Container Ship",
        "description": "Vessel designed to carry containers.",
        "capacity": 5000,
        "dimensions": {
          "maxNumberOfRows": 20,
          "maxNumberOfBays": 10,
          "maxNumberOfTiers": 8
        },
        "measurements": {
          "length": 300.0,
          "beam": 45.0,
          "draft": 15.0
        }
      }
    ]
  }
]
```

### 5.17 Example Request (Update)

```json
PUT /api/dock/1
{
  "name": "Dock A1 - Extended",
  "terminal": "North Terminal",
  "berth": "Berth 1 Extended",
  "length": 400.0,
  "depth": 60.0,
  "maxDraft": 18.0,
  "numberOfSTSCranes": 6,
  "x": 110.0,
  "y": 210.0,
  "z": 0.0,
  "allowedVesselTypeIds": [1, 2, 3]
}
```

### 5.18 Example Response (Update Success)

```json
204 No Content
```

### 5.19 Error Handling

- Missing or invalid required fields → `400 Bad Request`.
- Negative or zero dimensions (length, depth, maxDraft, numberOfSTSCranes) → `400 Bad Request` with field-specific message.
- Incompatible vessel types → `400 Bad Request` with detailed message listing each incompatibility:
  - "Container Ship (ID: 1): vessel length (380m) > dock length (350m)"
  - "Panamax (ID: 3): vessel beam (55m) > dock depth (50m), vessel draft (20m) > dock max draft (15m)"
- Duplicate name or location → `409 Conflict` with message: "Dock with the same name or location already exists."
- Non-existent dock (for update/get) → `404 Not Found` with message: "Dock not found."
- Non-existent vessel type ID → `404 Not Found` with message: "Vessel type with ID X not found."

**Example Error Response (Incompatible Vessel Type):**

```json
400 Bad Request
{
  "error": "The following vessel types are incompatible with the dock's physical constraints:\nContainer Ship XL (ID: 3): vessel length (380m) > dock length (350m), vessel draft (20m) > dock max draft (15m)"
}
```

**Example Error Response (Duplicate Location):**

```json
409 Conflict
{
  "error": "Dock with the same name or location already exists"
}
```

### 5.20 Acceptance Tests

| Test | Description                                 | Criteria                                                  |
| ---- | ------------------------------------------- | --------------------------------------------------------- |
| T1   | Register dock with valid data               | Returns Dock entity, HTTP 201 Created                     |
| T2   | Register with missing name                  | Throws `ArgumentException`, HTTP 400 Bad Request          |
| T3   | Register with missing location              | Throws `ArgumentException`, HTTP 400 Bad Request          |
| T4   | Register with negative length               | Throws `ArgumentException`, HTTP 400 Bad Request          |
| T5   | Register with negative depth                | Throws `ArgumentException`, HTTP 400 Bad Request          |
| T6   | Register with negative maxDraft             | Throws `ArgumentException`, HTTP 400 Bad Request          |
| T7   | Register with negative numberOfSTSCranes    | Throws `ArgumentException`, HTTP 400 Bad Request          |
| T8   | Register with incompatible vessel types     | Throws `ArgumentException`, HTTP 400 Bad Request          |
| T9   | Register with duplicate name                | Throws `ConflictHttpException`, HTTP 409 Conflict         |
| T10  | Register with duplicate location            | Throws `ConflictHttpException`, HTTP 409 Conflict         |
| T11  | Register with non-existent vessel type ID   | Throws `NotFoundHttpException`, HTTP 404 Not Found        |
| T12  | Get all docks                               | Returns List\<Dock\>, HTTP 200 OK                         |
| T13  | Get dock by valid ID                        | Returns Dock entity, HTTP 200 OK                          |
| T14  | Get dock by non-existent ID                 | Throws `NotFoundHttpException`, HTTP 404 Not Found        |
| T15  | Search with matching term                   | Returns filtered List\<Dock\>, HTTP 200 OK                |
| T16  | Search with no matches                      | Returns empty list, HTTP 200 OK                           |
| T17  | Filter by vessel type                       | Returns docks with specified vessel type, HTTP 200 OK     |
| T18  | Update with valid data                      | Returns DockDto, HTTP 204 No Content                      |
| T19  | Update non-existent dock                    | Throws `NotFoundHttpException`, HTTP 404 Not Found        |
| T20  | Update with duplicate name (different dock) | Throws `ConflictHttpException`, HTTP 409 Conflict         |
| T21  | Update with incompatible vessel types       | Throws `ArgumentException`, HTTP 400 Bad Request          |

---

## 6. Implementation

The implementation follows the design specified in the C4+1 diagrams. Key components:

- **Domain Layer:**

  - `Dock.cs` - Aggregate root with business logic and vessel compatibility validation
  - `DockLocation.cs` - Value object for location data (Terminal, Berth, X, Y, Z)
  - `IDocksRepository.cs` - Repository interface

- **Application Layer:**

  - `DockService.cs` - Application service orchestrating use cases
  - `IDockService.cs` - Service interface
  - DTOs: `CreateDockDto.cs`, `UpdateDockDto.cs`, `DockDto.cs`

- **Infrastructure Layer:**

  - `DocksRepository.cs` - EF Core repository implementation with search and eager loading
  - `ApplicationDbContext.cs` - DbContext with DbSet for Docks
  - `UnitOfWork.cs` - Transaction management

- **WebApi Layer:**
  - `DockController.cs` - REST API controller with CRUD and search endpoints

### 6.1 Key Implementation Details

**Dock Aggregate:**

- Encapsulates all validation logic in the `Update` method.
- Enforces vessel type compatibility by validating dimensions against dock capacity.
- Uses value object `DockLocation` to ensure immutability and encapsulation of location data.
- Protected parameterless constructor for EF Core.
- Private method `ValidateVesselTypeCompatibility` performs detailed compatibility checks and provides clear error messages listing all incompatibilities.

**DockLocation Value Object:**

- Encapsulates Terminal, Berth, and 3D coordinates (X, Y, Z).
- Validates that Terminal and Berth are not empty and meet length requirements.
- Immutable after creation (record type).
- Used to uniquely identify dock location within the port.

**DockService:**

- Handles duplicate detection (name and location) before register/update.
- Fetches vessel types from repository based on provided IDs.
- Validates that all referenced vessel type IDs exist in the database.
- Maps between DTOs and domain models.
- Coordinates with repository and unit of work.

**DocksRepository:**

- Implements search with case-insensitive partial matching on Name, Terminal, and Berth.
- Implements filtering by vessel type using LINQ query.
- Uses eager loading (`Include`) to load AllowedVesselTypes and avoid N+1 query issues.
- Provides methods to check for duplicate names and locations.
- Uses EF Core for data access.

---

## 7. Integration/Demonstration

### Usage Flow

1. **Register Dock:** Port Authority Officer fills in dock details including name, location (terminal, berth, coordinates), physical characteristics (length, depth, max draft), number of STS cranes, and selects allowed vessel types; API validates vessel compatibility and stores in database.
2. **List Docks:** Officer or other users query all docks to view available berthing capacity.
3. **Search Docks:** Officer searches for specific docks by name, terminal, or berth using partial matching.
4. **Filter by Vessel Type:** Officer filters docks by allowed vessel type to identify which docks can accommodate specific vessel categories.
5. **Get Dock Details:** Officer retrieves full details of a specific dock by ID, including all allowed vessel types.
6. **Update Dock:** Officer selects a dock, edits details (dimensions, location, allowed vessel types), and submits; API validates vessel compatibility, checks for conflicts, and updates the record.
7. **Reference in Vessel Visit Management:** When planning vessel visits, the system uses dock records to assign vessels to appropriate berths based on compatibility.

### Testing

- Functionality can be tested via API endpoints using tools like **Postman**, **Swagger/Scalar**, or **curl**.
- Unit tests cover:
  - Domain entity validation logic
  - Value object constraints
  - Vessel type compatibility validation
  - Service layer business rules
  - Repository search and filter functionality
- Integration tests verify:
  - End-to-end API workflows
  - Database persistence and eager loading
  - Transaction handling
  - Conflict detection and duplicate prevention

This functionality ensures that docks are properly managed with realistic physical constraints, providing a foundation for safe and efficient vessel berthing operations and supporting realistic operational planning across the port management system.

---

## 8. Observations

- Vessel type compatibility validation is critical for preventing operational issues; the system ensures vessels cannot be assigned to docks that cannot physically accommodate them.
- The 3D coordinate system (X, Y, Z) enables future visualization features and precise dock positioning in port layout diagrams.
- Dock updates do not cascade to existing vessel visits; this maintains historical accuracy and prevents unintended changes to past operations.
- The number of STS cranes is a key factor in determining cargo handling efficiency and turnaround time for vessels.
- Future enhancements may include dynamic availability tracking (occupied vs. available), scheduling conflicts, and integration with vessel arrival/departure systems.
