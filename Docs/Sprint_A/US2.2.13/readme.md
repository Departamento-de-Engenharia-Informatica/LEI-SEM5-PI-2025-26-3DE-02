````markdown
# US 2.2.13 — Qualification Management

## 1. Context

A Logistics Operator manages qualifications that represent skills and certifications required for port operations. These qualifications must be registered in the system before they can be assigned to staff members or resources.

This user story covers the process of **creating and updating qualifications** by an authorized **Logistics Operator**. Each qualification has a unique code and a descriptive name (e.g., "STS_CRANE_OP" for "STS Crane Operator", "TRUCK_DRIVER" for "Truck Driver"). The system ensures that qualification codes are unique and provides search and filter capabilities for efficient management.

### 1.1 List of Issues

**Analysis:**
- Identify entities, value objects, and rules for qualification management.
- Define unique code constraint and validation rules.
- Define aggregate boundaries and business rules.

**Design:**
- Define service and repository API for create, update, and search operations.
- Model the flows and components in C4+1 diagrams (4 levels with multiple views).
- Design domain model following DDD principles.

**Implementation:**
- Implement `QualificationService` with Create, Update, and Search operations.
- Implement `Qualification` entity with business logic and invariants.
- Persist via `QualificationRepository` and `UnitOfWork`.
- Expose REST API endpoints via `QualificationsController`.

**Test:**
- Validate create success and validation failures.
- Test unique code constraint enforcement.
- Validate update operations with code changes.
- Test search functionality by code and name.

---

## 2. Client Clarifications

- Each qualification has a unique code (e.g., "STS_CRANE_OP", "TRUCK_DRIVER").
- Qualification code must be unique across the system.
- Qualification name is descriptive and can be updated.
- Qualifications can be searched and filtered by code or name.
- A qualification must exist in the system before it can be assigned to staff members or resources.
- All creation and modification operations are timestamped for audit trail.

---

## 3. Requirements

**As a** Logistics Operator  
**I want** to register and manage qualifications (create, update)  
**So that** staff members and resources can be consistently associated with the correct skills and certifications required for port operations.

### Acceptance Criteria

- Each qualification has a unique code and a descriptive name (e.g., "STS Crane Operator," "Truck Driver").
- Qualifications must be searchable and filterable by code or name.
- A qualification must exist before it can be assigned to staff members or resources.
- The system prevents duplicate qualification codes.
- All qualifications have creation and update timestamps.
- Updating a qualification's code must check for uniqueness.

### Dependencies / References

- **US 2.2.11 – Staff Member Management:** Staff members reference qualifications.
- **US 2.2.12 – Physical Resource Management:** Resources reference required qualifications.

---

## 4. Analysis

### 4.1 Domain Model

**Entities:**
- `Qualification` (Entity) - Represents a skill or certification with unique code and name.

**Value Objects:**
- `QualificationId` - Guid-based identifier for qualifications.

**Enumerations:**
- None

**Services:**
- `QualificationService` (Application Layer) - Orchestrates use cases and validates uniqueness.

**Repositories:**
- `IQualificationRepository` (Domain Layer) - Persistence contract.
- `QualificationRepository` (Infrastructure Layer) - EF Core implementation.

**DTOs:**
- `CreateQualificationDto` - Input for creating qualifications.
- `UpdateQualificationDto` - Input for updating qualifications.

**Persistence:**
- `ApplicationDbContext` - EF Core DbContext with DbSet for Qualifications.
- `UnitOfWork` - Manages database transactions.

### 4.2 Business Rules

**Domain-Level Validations (enforced by entity):**
1. `code` and `name` are mandatory (not null or whitespace).
2. `code` must be unique across all qualifications.
3. Qualification fields are updated with timestamp tracking.

**Service-Level Validations:**
- Code uniqueness is checked before creating or updating qualifications.
- All changes are audited with timestamps (CreatedAt, UpdatedAt).

---

## 5. Design

### 5.1 Realization

The implementation follows a layered DDD architecture:

**QualificationsController** (WebApi)  
↓ calls  
**QualificationService** (Application)  
↓ uses  
**QualificationRepository** (Infrastructure)  
↓ persists  
**Qualification Entity** (Domain)  
↓ stored in  
**ApplicationDbContext** + **UnitOfWork** (Infrastructure)

### 5.2 Architecture Overview

This feature belongs to the **Port Management System backend**, implemented in ASP.NET Core and C#. The architecture follows **Domain-Driven Design (DDD)** principles with a layered approach:

- **Domain Layer:** Contains the `Qualification` entity with encapsulated business logic and validation.
- **Application Layer:** `QualificationService` orchestrates use cases and validates uniqueness constraints.
- **Infrastructure Layer:** `QualificationRepository` handles persistence using Entity Framework Core.
- **API Layer:** `QualificationsController` exposes RESTful endpoints.

### 5.3 C4+1 Model Documentation

The system architecture is documented using the **C4+1 model** across 4 levels of abstraction, each with multiple views:

#### **Level 1 - Context (System Level)**
High-level view showing the system as a black box and its interactions with external actors.

- **Logical View:** `Docs/Sprint_A/US2.2.13/C4/level-1/logical-view/components.puml`  
  Shows the Port Management System and its relationship with external systems.

- **Scenario View:** `Docs/Sprint_A/US2.2.13/C4/level-1/scenario-view/use-case.puml`  
  Shows use cases: Create Qualification, Update Qualification.

- **Process View:**
  - Create: `Docs/Sprint_A/US2.2.13/C4/level-1/process-view/ssd-create.puml`
  - Update: `Docs/Sprint_A/US2.2.13/C4/level-1/process-view/ssd-update.puml`

#### **Level 2 - Container (Application Level)**
Shows the main containers (applications) and their technologies.

- **Logical View:** `Docs/Sprint_A/US2.2.13/C4/level-2/logical-view/components.puml`  
  Shows Web Application, API Application, and Database containers.

- **Implementation View:** `Docs/Sprint_A/US2.2.13/C4/level-2/implementation-view/packages.puml`  
  Shows package structure: Domain, Application, Infrastructure, WebApi.

- **Scenario View:** `Docs/Sprint_A/US2.2.13/C4/level-2/scenario-view/use-case.puml`  
  Shows use cases organized by container.

- **Process View:**
  - Create: `Docs/Sprint_A/US2.2.13/C4/level-2/process-view/ssd-create.puml`
  - Update: `Docs/Sprint_A/US2.2.13/C4/level-2/process-view/ssd-update.puml`

#### **Level 3 - Component (Module Level)**
Shows the main components within each container.

- **Logical View:** `Docs/Sprint_A/US2.2.13/C4/level-3/logical-view/components.puml`  
  Shows QualificationsController, QualificationService, QualificationRepository, and Domain components.

- **Implementation View:** `Docs/Sprint_A/US2.2.13/C4/level-3/implementation-view/packages.puml`  
  Shows packages with main classes: Qualification, QualificationId.

- **Physical View:** `Docs/Sprint_A/US2.2.13/C4/level-3/physical-view/deployment.puml`  
  Shows deployment on Application Server and Database Server.

- **Process View:**
  - Create: `Docs/Sprint_A/US2.2.13/C4/level-3/process-view/ssd-create.puml`
  - Update: `Docs/Sprint_A/US2.2.13/C4/level-3/process-view/ssd-update.puml`

#### **Level 4 - Code (Class Level)**
Shows detailed class structure with attributes, methods, and relationships.

- **Logical View:** `Docs/Sprint_A/US2.2.13/C4/level-4/logical-view/components.puml`  
  Shows detailed component diagram with responsibilities.

- **Implementation View:** `Docs/Sprint_A/US2.2.13/C4/level-4/implementation-view/classes.puml`  
  Shows complete class diagram with all attributes, methods, and relationships.

- **Physical View:** `Docs/Sprint_A/US2.2.13/C4/level-4/physical-view/deployment.puml`  
  Shows detailed infrastructure with DLLs (WebApi.dll, Application.dll, Infrastructure.dll) and database tables.

- **Process View:**
  - Create: `Docs/Sprint_A/US2.2.13/C4/level-4/process-view/sd-create.puml`
  - Update: `Docs/Sprint_A/US2.2.13/C4/level-4/process-view/sd-update.puml`

### 5.4 Applied Patterns

- **DDD Entity Pattern:** `Qualification` is an entity with identity and lifecycle.
- **Repository Pattern:** Abstracts data persistence with `IQualificationRepository`.
- **Unit of Work Pattern:** Manages database transactions.
- **DTO Pattern:** Separates API contracts from domain models.
- **Service Layer Pattern:** Orchestrates business operations and cross-entity validations.
- **Dependency Injection:** Loose coupling between layers.

### 5.5 Data Model

#### Qualification

| Field | Type | Validation & Comments |
|--------|------|------------------------|
| `Id` | Guid | Auto-generated unique identifier |
| `Code` | string (max 50) | Required; unique across system; e.g., "STS_CRANE_OP" |
| `Name` | string (max 200) | Required; descriptive name; e.g., "STS Crane Operator" |
| `CreatedAt` | DateTime | Auto-generated (UTC); timestamp of creation |
| `UpdatedAt` | DateTime | Auto-updated on every modification (UTC) |

### 5.6 API Endpoints

| Method | Endpoint | Description |
|---------|-----------|-------------|
| `GET` | `/api/qualifications` | List all qualifications (with optional search filters) |
| `GET` | `/api/qualifications/{id}` | Retrieve a specific qualification by ID |
| `POST` | `/api/qualifications` | Create a new qualification |
| `PUT` | `/api/qualifications/{id}` | Update an existing qualification |
| `GET` | `/api/qualifications?code={code}&name={name}` | Search qualifications by code or name (partial match) |

### 5.7 Example Request (Create)

```json
POST /api/qualifications
{
  "code": "STS_CRANE_OP",
  "name": "STS Crane Operator"
}
```

### 5.8 Example Response (Success)

```json
201 Created
Location: /api/qualifications/3fa85f64-5717-4562-b3fc-2c963f66afa6
{
  "id": "3fa85f64-5717-4562-b3fc-2c963f66afa6",
  "code": "STS_CRANE_OP",
  "name": "STS Crane Operator",
  "createdAt": "2025-10-22T14:30:00Z",
  "updatedAt": "2025-10-22T14:30:00Z"
}
```

### 5.9 Example Request (Update)

```json
PUT /api/qualifications/3fa85f64-5717-4562-b3fc-2c963f66afa6
{
  "id": "3fa85f64-5717-4562-b3fc-2c963f66afa6",
  "code": "STS_CRANE_OPERATOR",
  "name": "Ship-to-Shore Crane Operator"
}
```

### 5.10 Example Response (Update)

```json
200 OK
{
  "id": "3fa85f64-5717-4562-b3fc-2c963f66afa6",
  "code": "STS_CRANE_OPERATOR",
  "name": "Ship-to-Shore Crane Operator",
  "createdAt": "2025-10-22T14:30:00Z",
  "updatedAt": "2025-10-22T15:45:00Z"
}
```

### 5.11 Error Handling

- Missing or invalid fields → `400 Bad Request`.
- Duplicate qualification code → `409 Conflict`.
- Non-existent qualification on update → `404 Not Found`.
- Validation errors → `400 Bad Request`.

**Example Error Response (Duplicate Code):**

```json
409 Conflict
{
  "error": "Qualification with code 'STS_CRANE_OP' already exists."
}
```

**Example Error Response (Not Found):**

```json
404 Not Found
{
  "error": "Qualification with id '3fa85f64-5717-4562-b3fc-2c963f66afa6' not found."
}
```

### 5.12 Acceptance Tests

| Test | Description | Criteria |
|------|-------------|----------|
| T1 | Create qualification with valid data | Returns Qualification with status `201 Created` |
| T2 | Create qualification with duplicate code | Throws `QualificationAlreadyExistsException`, HTTP 409 Conflict |
| T3 | Create qualification with missing code | Throws `ArgumentException`, HTTP 400 Bad Request |
| T4 | Create qualification with missing name | Throws `ArgumentException`, HTTP 400 Bad Request |
| T5 | Update qualification with valid data | Returns updated Qualification, HTTP 200 OK |
| T6 | Update non-existent qualification | Throws `QualificationNotFoundException`, HTTP 404 Not Found |
| T7 | Update qualification with duplicate code | Throws `QualificationAlreadyExistsException`, HTTP 409 Conflict |
| T8 | Search qualifications by code | Returns filtered list of qualifications |
| T9 | Search qualifications by name | Returns filtered list of qualifications |
| T10 | Get qualification by ID | Returns qualification or 404 Not Found |

---

## 6. Implementation

The implementation follows the design specified in the C4+1 diagrams. Key components:

- **Domain Layer:**
  - `Qualification.cs` - Entity with business logic and validation
  - `QualificationId.cs` - Value object for qualification identifier
  - `QualificationNotFoundException.cs` - Exception for not found scenarios
  - `QualificationAlreadyExistsException.cs` - Exception for duplicate codes
  - `IQualificationRepository.cs` - Repository interface

- **Application Layer:**
  - `QualificationService.cs` - Application service orchestrating use cases
  - DTOs: `CreateQualificationDto.cs`, `UpdateQualificationDto.cs`

- **Infrastructure Layer:**
  - `QualificationRepository.cs` - EF Core repository implementation
  - `ApplicationDbContext.cs` - DbContext with Qualifications DbSet
  - `UnitOfWork.cs` - Transaction management

- **WebApi Layer:**
  - `QualificationsController.cs` - REST API controller

---

## 7. Integration/Demonstration

### Usage Flow

1. **Create Qualification:** Logistics Operator creates a new qualification via POST with unique code and name.
2. **Assign to Staff/Resources:** The qualification can now be assigned to staff members (US 2.2.11) or resources (US 2.2.12).
3. **Update Qualification:** Operator can update code or name; system validates uniqueness.
4. **Search Qualifications:** Operator can search by code or name for efficient management.

This functionality enables the system to maintain a consistent catalog of skills and certifications, ensuring that only valid qualifications are assigned to staff and resources. It forms the foundation for workforce management and resource capability tracking in port operations.

---

## 8. Observations

No observations.

````