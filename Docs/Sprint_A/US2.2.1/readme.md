# US 2.2.1 — Vessel Types Management

## 1. Context

A Port Authority Officer needs to manage the classification of vessels by defining and maintaining vessel types with their operational characteristics and physical dimensions. Vessel types serve as templates that define the constraints and capabilities of different categories of vessels (e.g., feeder, Panamax, Post-Panamax, ULCV).

This user story covers the process of **creating, updating, searching, and retrieving vessel types** by an authorized **Port Authority Officer**. Each vessel type defines crucial operational parameters such as container capacity, dimensional constraints (bays, rows, tiers), and physical measurements (length, beam, draft) that directly impact port operations including dock assignments, crane requirements, and cargo handling capacity.

The system ensures that all vessel types adhere to realistic maritime standards and physical constraints, preventing the registration of vessels with impossible or impractical dimensions.

### 1.1 List of Issues

**Analysis:**

- Identify entities, value objects and validation rules for vessel type definition.
- Define realistic maritime proportions and capacity constraints.
- Establish domain model following DDD principles.
- Define aggregate boundaries and business rules.

**Design:**

- Define service and repository API for CRUD operations and search functionality.
- Model the flows and components in C4+1 diagrams (4 levels with multiple views).
- Design domain model with proper encapsulation of business logic.
- Ensure validation logic is centralized in domain entities and value objects.

**Implementation:**

- Implement `VesselTypeService` with Create, Read, Update, and Search operations.
- Implement `VesselType` aggregate root with business logic and invariants.
- Implement value objects `VesselDimensions` and `VesselMeasurements` for encapsulation.
- Persist via `VesselTypeRepository` and `UnitOfWork`.
- Expose REST API endpoints via `VesselTypeController`.

**Test:**

- Validate create success with proper data.
- Validate all field requirements and constraints.
- Test capacity vs. dimensions validation.
- Test realistic proportion validations (beam < length, draft < beam/2).
- Test search and filter functionality.
- Test duplicate name/description prevention.
- Test update operations with conflict detection.

---

## 2. Client Clarifications

- All vessel types must have unique names and descriptions to prevent confusion.
- Capacity validation ensures it does not exceed the theoretical maximum based on container slot dimensions.
- Physical measurements must follow realistic maritime proportions to ensure operational feasibility.
- Vessel types are referenced when registering individual vessel records (US 2.2.2).

---

## 3. Requirements

**As a** Port Authority Officer  
**I want** to create and update vessel types  
**So that** vessels can be classified consistently and their operational constraints are properly defined.

### Acceptance Criteria

- Vessel types must include attributes: name, description, capacity, and operational constraints (maximum number of rows, bays, and tiers).
- Vessel types must include physical measurements (length, beam, and draft) to define vessel dimensions.
- Vessel types must be available for reference when registering vessel records.
- Vessel types must be searchable and filterable by name and description.
- The system must validate that capacity does not exceed the physical container slot limit based on dimensions.
- The system must validate realistic vessel proportions (beam < length, draft < beam/2).
- The system must prevent duplicate vessel types with the same name or description.
- All validation errors must return clear, actionable error messages.

### Dependencies / References

- **US 2.2.2 – Vessel Registration:** Vessels must reference a valid vessel type during registration.
- **System Description, Section 3.1.3 (Vessels):** Defines the importance of vessel categories in determining operational constraints such as dock size, crane requirements, and cargo capacity.

---

## 4. Analysis

### 4.1 Domain Model

**Entities:**

- `VesselType` (Aggregate Root) - Manages vessel type classification with operational and physical constraints.

**Value Objects:**

- `VesselTypeId` - Strongly-typed identifier for vessel types.
- `VesselDimensions` - Encapsulates container slot dimensions (rows, bays, tiers) with validation.
- `VesselMeasurements` - Encapsulates physical measurements (length, beam, draft) with realistic proportion validation.

**Services:**

- `VesselTypeService` (Application Layer) - Orchestrates use cases and validates business rules.
- `IVesselTypeService` - Service interface.

**Repositories:**

- `IVesselTypeRepository` (Domain Layer) - Persistence contract.
- `VesselTypeRepository` (Infrastructure Layer) - EF Core implementation.

**DTOs:**

- `CreateVesselTypeDto` - Input for creating vessel types.
- `UpdateVesselTypeDto` - Input for updating vessel types.
- `VesselTypeResponseDto` - Output representation of vessel types.

**Persistence:**

- `ApplicationDbContext` - EF Core DbContext with DbSet for VesselTypes.
- `UnitOfWork` - Manages database transactions.

### 4.2 Business Rules

**Domain-Level Validations (enforced by aggregate):**

1. `Name` and `Description` are mandatory and cannot be empty or whitespace.
2. `Capacity` must be a positive integer.
3. `MaxNumberOfRows`, `MaxNumberOfBays`, and `MaxNumberOfTiers` must all be positive integers.
4. `Capacity` cannot exceed the maximum possible container slots calculated as:  
   **MaxPossibleSlots = MaxNumberOfBays × MaxNumberOfRows × MaxNumberOfTiers**
5. `Length`, `Beam`, and `Draft` must all be positive numbers (in meters).
6. **Realistic maritime proportions:**
   - `Beam` must be less than `Length` (beam >= length is unrealistic)
   - `Draft` must be less than `Beam / 2` (draft >= beam/2 is unrealistic)
7. All vessel dimensions and measurements are immutable value objects; changes require creating new instances.

**Service-Level Validations:**

- When creating a vessel type, the system must check that no existing vessel type has the same `Name` or `Description`.
- When updating a vessel type, the system must check that no other vessel type (excluding the current one) has the same `Name` or `Description`.
- Search queries are case-insensitive and match partial strings in both `Name` and `Description` fields.

---

## 5. Design

### 5.1 Realization

The implementation follows a layered DDD architecture:

**VesselTypeController** (WebApi)  
↓ calls  
**VesselTypeService** (Application)  
↓ uses  
**VesselTypeRepository** (Infrastructure)  
↓ persists  
**VesselType Aggregate** (Domain)  
↓ stored in  
**ApplicationDbContext** + **UnitOfWork** (Infrastructure)

### 5.2 Architecture Overview

This feature belongs to the **Port Management System backend**, implemented in ASP.NET Core and C#. The architecture follows **Domain-Driven Design (DDD)** principles with a layered approach:

- **Domain Layer:** Contains the `VesselType` aggregate root with encapsulated business logic, value objects (`VesselDimensions`, `VesselMeasurements`), and the repository interface (`IVesselTypeRepository`).
- **Application Layer:** `VesselTypeService` orchestrates use cases, validates cross-cutting concerns, and maps between domain models and DTOs.
- **Infrastructure Layer:** `VesselTypeRepository` handles persistence using Entity Framework Core.
- **API Layer:** `VesselTypeController` exposes RESTful endpoints for vessel type management.

### 5.3 C4+1 Model Documentation

The system architecture is documented using the **C4+1 model** across 4 levels of abstraction, each with multiple views:

#### **Level 1 - Context (System Level)**

High-level view showing the system as a black box and its interactions with external actors.

- **Logical View:** `Docs/Sprint_A/US2.2.1/level-1/logical-view/svg/components.svg`  
  Shows the Port Management System and its relationship with external systems and actors (Port Authority Officer).

- **Scenario View:** `Docs/Sprint_A/US2.2.1/level-1/scenario-view/svg/use-case.svg`  
  Shows use cases: Create Vessel Type, Update Vessel Type, Search Vessel Types.

- **Process View:**
  - Create: `Docs/Sprint_A/US2.2.1/level-1/process-view/svg/ssd-create.svg`
  - Update: `Docs/Sprint_A/US2.2.1/level-1/process-view/svg/ssd-update.svg`
  - Search: `Docs/Sprint_A/US2.2.1/level-1/process-view/svg/ssd-search.svg`

#### **Level 2 - Container (Application Level)**

Shows the main containers (applications) and their technologies.

- **Logical View:** `Docs/Sprint_A/US2.2.1/level-2/logical-view/svg/components.svg`  
  Shows Web Application, API Application, and Database containers.

- **Implementation View:** `Docs/Sprint_A/US2.2.1/level-2/implementation-view/svg/packages.svg`  
  Shows package structure: Domain, Application, Infrastructure, WebApi.

- **Scenario View:** `Docs/Sprint_A/US2.2.1/level-2/scenario-view/svg/use-case.svg`  
  Shows use cases organized by container.

- **Process View:**
  - Create: `Docs/Sprint_A/US2.2.1/level-2/process-view/svg/ssd-create.svg`
  - Update: `Docs/Sprint_A/US2.2.1/level-2/process-view/svg/ssd-update.svg`
  - Search: `Docs/Sprint_A/US2.2.1/level-2/process-view/svg/ssd-search.svg`

#### **Level 3 - Component (Module Level)**

Shows the main components within each container.

- **Logical View:** `Docs/Sprint_A/US2.2.1/level-3/logical-view/svg/components.svg`  
  Shows VesselTypeController, VesselTypeService, VesselTypeRepository, and Domain components.

- **Implementation View:** `Docs/Sprint_A/US2.2.1/level-3/implementation-view/svg/packages.svg`  
  Shows packages with main classes: VesselType, VesselDimensions, VesselMeasurements, VesselTypeId.

- **Physical View:** `Docs/Sprint_A/US2.2.1/level-3/physical-view/svg/deployment.svg`  
  Shows deployment on Web Server, Application Server, and Database Server.

- **Process View:**
  - Create: `Docs/Sprint_A/US2.2.1/level-3/process-view/svg/ssd-create.svg`
  - Update: `Docs/Sprint_A/US2.2.1/level-3/process-view/svg/ssd-update.svg`
  - Search: `Docs/Sprint_A/US2.2.1/level-3/process-view/svg/ssd-search.svg`

#### **Level 4 - Code (Class Level)**

Shows detailed class structure with attributes, methods, and relationships.

- **Logical View:** `Docs/Sprint_A/US2.2.1/level-4/logical-view/svg/components.svg`  
  Shows detailed component diagram with responsibilities.

- **Implementation View:** `Docs/Sprint_A/US2.2.1/level-4/implementation-view/svg/classes.svg`  
  Shows complete class diagram with all attributes, methods, and relationships:

  - `VesselType` aggregate root with Update method
  - `VesselDimensions` value object (MaxNumberOfRows, MaxNumberOfBays, MaxNumberOfTiers)
  - `VesselMeasurements` value object (Length, Beam, Draft)
  - `VesselTypeId` strongly-typed identifier
  - `VesselTypeService` with CRUD operations
  - `VesselTypeRepository` with search functionality
  - `VesselTypeController` REST endpoints

- **Physical View:** `Docs/Sprint_A/US2.2.1/level-4/physical-view/svg/deployment.svg`  
  Shows detailed infrastructure with DLLs (WebApi.dll, Application.dll, Infrastructure.dll, Domain.dll) and database tables.

- **Process View:**
  - Create: `Docs/Sprint_A/US2.2.1/level-4/process-view/svg/sd-create.svg`
  - Update: `Docs/Sprint_A/US2.2.1/level-4/process-view/svg/sd-update.svg`
  - Search: `Docs/Sprint_A/US2.2.1/level-4/process-view/svg/sd-search.svg`

### 5.4 Applied Patterns

- **DDD Aggregate Pattern:** `VesselType` is the aggregate root that ensures consistency and enforces invariants.
- **Repository Pattern:** Abstracts data persistence with `IVesselTypeRepository`.
- **Unit of Work Pattern:** Manages database transactions and ensures atomicity.
- **Value Object Pattern:** Encapsulates validation logic and immutability (`VesselDimensions`, `VesselMeasurements`).
- **DTO Pattern:** Separates API contracts from domain models.
- **Service Layer Pattern:** Orchestrates business operations and cross-aggregate validations.
- **Dependency Injection:** Loose coupling between layers.
- **Strongly-Typed IDs:** `VesselTypeId` provides type safety and prevents primitive obsession.

### 5.5 Data Model

#### Vessel Type (VesselType)

| Field          | Type                              | Validation & Comments                                                                          |
| -------------- | --------------------------------- | ---------------------------------------------------------------------------------------------- |
| `Id`           | VesselTypeId (int)                | Auto-generated; strongly-typed identifier                                                      |
| `Name`         | string                            | Required; must not be empty or whitespace; must be unique                                      |
| `Description`  | string                            | Required; must not be empty or whitespace; must be unique                                      |
| `Capacity`     | int                               | Required; must be positive; cannot exceed MaxNumberOfBays × MaxNumberOfRows × MaxNumberOfTiers |
| `Dimensions`   | VesselDimensions (Value Object)   | Required; encapsulates MaxNumberOfRows, MaxNumberOfBays, MaxNumberOfTiers                      |
| `Measurements` | VesselMeasurements (Value Object) | Required; encapsulates Length, Beam, Draft with proportion validation                          |

#### Vessel Dimensions (Value Object)

| Field              | Type | Validation & Comments                                                     |
| ------------------ | ---- | ------------------------------------------------------------------------- |
| `MaxNumberOfRows`  | int  | Required; must be positive (> 0); represents widthwise container slots    |
| `MaxNumberOfBays`  | int  | Required; must be positive (> 0); represents longitudinal container slots |
| `MaxNumberOfTiers` | int  | Required; must be positive (> 0); represents vertical container stack     |

#### Vessel Measurements (Value Object)

| Field    | Type   | Validation & Comments                                                          |
| -------- | ------ | ------------------------------------------------------------------------------ |
| `Length` | double | Required; must be positive (> 0); measured in meters                           |
| `Beam`   | double | Required; must be positive (> 0); must be less than Length; measured in meters |
| `Draft`  | double | Required; must be positive (> 0); must be less than Beam/2; measured in meters |

### 5.6 API Endpoints

| Method | Endpoint                                        | Description                                                                            |
| ------ | ----------------------------------------------- | -------------------------------------------------------------------------------------- |
| `GET`  | `/api/vessel-type`                              | List all vessel types                                                                  |
| `GET`  | `/api/vessel-type/{id}`                         | Retrieve a specific vessel type by ID                                                  |
| `GET`  | `/api/vessel-type/search?nameOrDescription=...` | Search and filter vessel types by name or description (case-insensitive partial match) |
| `POST` | `/api/vessel-type`                              | Create a new vessel type                                                               |
| `PUT`  | `/api/vessel-type/{id}`                         | Update an existing vessel type                                                         |

### 5.7 Example Request (Create)

```json
POST /api/vessel-type
{
  "name": "Container Ship",
  "description": "Vessel designed to carry containers.",
  "capacity": 5000,
  "maxNumberOfRows": 20,
  "maxNumberOfBays": 10,
  "maxNumberOfTiers": 8,
  "length": 300.0,
  "beam": 45.0,
  "draft": 15.0
}
```

### 5.8 Example Response (Create Success)

```json
201 Created
Location: /api/vessel-type/1
{
  "id": 1,
  "name": "Container Ship",
  "description": "Vessel designed to carry containers.",
  "capacity": 5000,
  "maxNumberOfRows": 20,
  "maxNumberOfBays": 10,
  "maxNumberOfTiers": 8,
  "length": 300.0,
  "beam": 45.0,
  "draft": 15.0
}
```

### 5.9 Example Request (Get All)

```json
GET /api/vessel-type
```

### 5.10 Example Response (Get All)

```json
200 OK
[
  {
    "id": 1,
    "name": "Container Ship",
    "description": "Vessel designed to carry containers.",
    "capacity": 5000,
    "maxNumberOfRows": 20,
    "maxNumberOfBays": 10,
    "maxNumberOfTiers": 8,
    "length": 300.0,
    "beam": 45.0,
    "draft": 15.0
  },
  {
    "id": 2,
    "name": "Bulk Carrier",
    "description": "Vessel designed to carry bulk cargo.",
    "capacity": 3000,
    "maxNumberOfRows": 15,
    "maxNumberOfBays": 8,
    "maxNumberOfTiers": 6,
    "length": 250.0,
    "beam": 40.0,
    "draft": 12.0
  }
]
```

### 5.11 Example Request (Get by Id)

```json
GET /api/vessel-type/1
```

### 5.12 Example Response (Get by Id)

```json
200 OK
{
  "id": 1,
  "name": "Container Ship",
  "description": "Vessel designed to carry containers.",
  "capacity": 5000,
  "maxNumberOfRows": 20,
  "maxNumberOfBays": 10,
  "maxNumberOfTiers": 8,
  "length": 300.0,
  "beam": 45.0,
  "draft": 15.0
}
```

### 5.13 Example Request (Search)

```json
GET /api/vessel-type/search?nameOrDescription=container
```

### 5.14 Example Response (Search)

```json
200 OK
[
  {
    "id": 1,
    "name": "Container Ship",
    "description": "Vessel designed to carry containers.",
    "capacity": 5000,
    "maxNumberOfRows": 20,
    "maxNumberOfBays": 10,
    "maxNumberOfTiers": 8,
    "length": 300.0,
    "beam": 45.0,
    "draft": 15.0
  }
]
```

### 5.15 Example Request (Update)

```json
PUT /api/vessel-type/1
{
  "name": "Container Ship XL",
  "description": "Extra-large vessel designed to carry containers.",
  "capacity": 8000,
  "maxNumberOfRows": 25,
  "maxNumberOfBays": 12,
  "maxNumberOfTiers": 10,
  "length": 350.0,
  "beam": 50.0,
  "draft": 18.0
}
```

### 5.16 Example Response (Update Success)

```json
204 No Content
```

### 5.17 Error Handling

- Missing or invalid required fields → `400 Bad Request`.
- Capacity exceeds dimensional limits → `400 Bad Request` with message: "Capacity exceeds possible container slots based on dimensions."
- Invalid proportions (beam >= length) → `400 Bad Request` with message: "Beam cannot be greater than length."
- Invalid proportions (draft >= beam/2) → `400 Bad Request` with message: "Draft is unrealistically large compared to beam."
- Duplicate name or description → `409 Conflict` with message: "Vessel type with the same name or description already exists."
- Non-existent vessel type (for update/get) → `404 Not Found` with message: "Vessel Type not found."

**Example Error Response (Invalid Capacity):**

```json
400 Bad Request
{
  "error": "Capacity exceeds possible container slots based on dimensions."
}
```

**Example Error Response (Duplicate Name):**

```json
409 Conflict
{
  "error": "Vessel type with the same name or description already exists"
}
```

### 5.18 Acceptance Tests

| Test | Description                                   | Criteria                                                  |
| ---- | --------------------------------------------- | --------------------------------------------------------- |
| T1   | Create vessel type with valid data            | Returns VesselTypeResponseDto, HTTP 201 Created           |
| T2   | Create with missing name                      | Throws `ArgumentException`, HTTP 400 Bad Request          |
| T3   | Create with missing description               | Throws `ArgumentException`, HTTP 400 Bad Request          |
| T4   | Create with negative capacity                 | Throws `ArgumentException`, HTTP 400 Bad Request          |
| T5   | Create with capacity exceeding dimensions     | Throws `ArgumentException`, HTTP 400 Bad Request          |
| T6   | Create with negative dimensions               | Throws `ArgumentException`, HTTP 400 Bad Request          |
| T7   | Create with beam >= length                    | Throws `ArgumentException`, HTTP 400 Bad Request          |
| T8   | Create with draft >= beam/2                   | Throws `ArgumentException`, HTTP 400 Bad Request          |
| T9   | Create with duplicate name                    | Throws `ConflictHttpException`, HTTP 409 Conflict         |
| T10  | Create with duplicate description             | Throws `ConflictHttpException`, HTTP 409 Conflict         |
| T11  | Get all vessel types                          | Returns List<VesselTypeResponseDto>, HTTP 200 OK          |
| T12  | Get vessel type by valid ID                   | Returns VesselTypeResponseDto, HTTP 200 OK                |
| T13  | Get vessel type by non-existent ID            | Throws `NotFoundHttpException`, HTTP 404 Not Found        |
| T14  | Search with matching term                     | Returns filtered List<VesselTypeResponseDto>, HTTP 200 OK |
| T15  | Search with no matches                        | Returns empty list, HTTP 200 OK                           |
| T16  | Update with valid data                        | Returns VesselTypeResponseDto, HTTP 204 No Content        |
| T17  | Update non-existent vessel type               | Throws `NotFoundHttpException`, HTTP 404 Not Found        |
| T18  | Update with duplicate name (different record) | Throws `ConflictHttpException`, HTTP 409 Conflict         |

---

## 6. Implementation

The implementation follows the design specified in the C4+1 diagrams. Key components:

- **Domain Layer:**

  - `VesselType.cs` - Aggregate root with business logic and validation
  - `VesselTypeId.cs` - Strongly-typed identifier
  - `VesselDimensions.cs` - Value object for container slot dimensions
  - `VesselMeasurements.cs` - Value object for physical measurements with proportion validation
  - `IVesselTypeRepository.cs` - Repository interface

- **Application Layer:**

  - `VesselTypeService.cs` - Application service orchestrating use cases
  - `IVesselTypeService.cs` - Service interface
  - DTOs: `CreateVesselTypeDto.cs`, `UpdateVesselTypeDto.cs`, `VesselTypeResponseDto.cs`

- **Infrastructure Layer:**

  - `VesselTypeRepository.cs` - EF Core repository implementation with search functionality
  - `ApplicationDbContext.cs` - DbContext with DbSet for VesselTypes
  - `UnitOfWork.cs` - Transaction management

- **WebApi Layer:**
  - `VesselTypeController.cs` - REST API controller with CRUD and search endpoints

### 6.1 Key Implementation Details

**VesselType Aggregate:**

- Encapsulates all validation logic in the `Update` method.
- Enforces capacity constraints based on dimensions.
- Uses value objects to ensure immutability and encapsulation.
- Protected parameterless constructor for EF Core.

**VesselDimensions Value Object:**

- Validates that all dimensions are positive.
- Immutable after creation.
- Used to calculate maximum theoretical capacity.

**VesselMeasurements Value Object:**

- Validates realistic maritime proportions.
- Ensures beam < length and draft < beam/2.
- Immutable after creation.

**VesselTypeService:**

- Handles duplicate detection before create/update.
- Maps between DTOs and domain models.
- Coordinates with repository and unit of work.

**VesselTypeRepository:**

- Implements search with case-insensitive partial matching.
- Provides methods to check for duplicate names/descriptions.
- Uses EF Core for data access.

---

## 7. Integration/Demonstration

### Usage Flow

1. **Create Vessel Type:** Port Authority Officer fills in vessel type details including name, description, capacity, dimensions, and measurements; API validates and stores in database.
2. **List Vessel Types:** Officer or other users query all vessel types to view available classifications.
3. **Search Vessel Types:** Officer searches for specific vessel types by name or description using partial matching.
4. **Get Vessel Type Details:** Officer retrieves full details of a specific vessel type by ID.
5. **Update Vessel Type:** Officer selects a vessel type, edits details, and submits; API validates, checks for conflicts, and updates the record.
6. **Reference in Vessel Registration:** When registering a new vessel (US 2.2.2), the system references an existing vessel type ID.

### Testing

- Functionality can be tested via API endpoints using tools like **Postman**, **Swagger/Scalar**, or **curl**.
- Unit tests cover:
  - Domain entity validation logic
  - Value object constraints
  - Service layer business rules
  - Repository search functionality
- Integration tests verify:
  - End-to-end API workflows
  - Database persistence
  - Transaction handling

This functionality ensures that vessel types are properly managed, providing a foundation for consistent vessel classification and supporting realistic operational planning across the port management system.

---

## 8. Observations

- Future enhancements may include vessel type categories (e.g., Feeder, Panamax, Post-Panamax, ULCV) as an enumeration or additional classification field.
- Vessel type updates do not cascade to existing vessel records; this maintains historical accuracy.
- Physical measurements follow international maritime standards and realistic operational constraints.
