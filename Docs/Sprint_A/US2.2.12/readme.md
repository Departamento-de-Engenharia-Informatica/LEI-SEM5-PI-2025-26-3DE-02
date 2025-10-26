# US 2.2.12 – Physical Resources Management

## 1. Context

This user story focuses on the management of **physical resources** within the Port Management System. These resources include cranes (fixed and mobile), trucks, and other equipment directly involved in vessel and yard operations. The goal is to maintain an accurate and up-to-date registry of all operational assets, their capabilities, and their current status to enable effective logistics planning and scheduling.

### 1.1 List of Issues

**Analysis:**
- Identify entities, value objects and rules for resource management (create, update, deactivate).
- Define resource kinds, operational capacity models, and status lifecycle.
- Define aggregate boundaries and business rules.

**Design:**
- Define service and repository API for create, update, deactivate, and search operations.
- Model the flows and components in C4+1 diagrams (4 levels with multiple views).
- Design domain model following DDD principles.

**Implementation:**
- Implement `ResourceService` with Create, Update, Deactivate, and Search operations.
- Implement `Resource` aggregate root with business logic and invariants.
- Persist via `ResourceRepository` and `UnitOfWork`.
- Expose REST API endpoints via `ResourceController`.

**Test:**
- Validate create success and validation failures.
- Validate update operations and status transitions.
- Test qualification code validation.
- Test search and filter capabilities.
- Test deactivation preserves data.

---

## 2. Client Clarifications

- Resources include cranes (fixed and mobile), trucks, and other equipment directly involved in vessel and yard operations.
- Each resource must have a unique alpha-numeric code and a description.
- Deactivation must not delete resource data but preserve it for audit and historical planning purposes.
- Resources can be reactivated if needed.
- Qualification requirements ensure only properly certified staff can be scheduled with the resource.

---

## 3. Requirements

**As a** Logistics Operator  
**I want** to register and manage physical resources (create, update, deactivate)  
**So that** they can be accurately considered during planning and scheduling operations.

### Acceptance Criteria

- Each resource must have a unique alpha-numeric code and a description.
- Each resource must store its operational capacity, which varies according to the kind of resource, and, if any, the assigned area (e.g., Dock A, Yard B).
- Additional properties must include:
  - Current availability status (active, inactive, under maintenance).
  - Setup time (in minutes), if relevant, before starting operations.
  - (Staff) Qualification requirements, ensuring only properly certified staff can be scheduled with the resource.
- Deactivation/reactivation must not delete resource data but preserve it for audit and historical planning purposes.
- Resources must be searchable and filterable by code, description, kind of resource, status.

### Dependencies / References

- **US 2.2.11 – Staff Management:** Resources require staff to operate.
- **US 2.2.13 – Qualifications Management:** Resources require qualified staff with specific certifications.

---

## 4. Analysis

### 4.1 Domain Model

**Entities:**
- `Resource` (Aggregate Root) - Manages physical resource data, operational capacity, qualifications, and status.

**Value Objects:**
- `ResourceId` - Unique identifier for resources.
- `ResourceCode` - Validates alphanumeric format and uniqueness.
- `ResourceStatus` - Enum (Active, Inactive, UnderMaintenance).
- `RecourseKind` - Enum (Crane_Fixed, Crane_Mobile, Truck, Other).
- `OperationalCapacity` - Type-dependent capacity description.

**Services:**
- `ResourceService` (Application Layer) - Orchestrates use cases and validates cross-aggregate references.
- `IResourceService` - Service interface.
- `QualificationService` - Validates qualification codes.

**Repositories:**
- `IResourceRepository` (Domain Layer) - Persistence contract.
- `ResourceRepository` (Infrastructure Layer) - EF Core implementation.

**DTOs:**
- `CreateResourceDto` - Input for creating resource.
- `UpdateResourceDto` - Input for updating resource.
- `ResourceDto` - Output representation of resource.

**Persistence:**
- `ApplicationDbContext` - EF Core DbContext with DbSet for Resources.
- `UnitOfWork` - Manages database transactions.

### 4.2 Business Rules

**Domain-Level Validations:**
1. `Code` must be unique and alphanumeric.
2. `Description`, `Kind`, `OperationalCapacity`, `Status`, and `SetupTimeMinutes` are required.
3. `SetupTimeMinutes` must be a non-negative integer (>= 0).
4. `Kind` must be one of the predefined enum values (Crane_Fixed, Crane_Mobile, Truck, Other).
5. `Status` must be one of the predefined enum values (Active, Inactive, UnderMaintenance).
6. When deactivating, the record is preserved with status changed to Inactive.
7. Qualification codes must reference valid qualifications in the system.

**Service-Level Validations:**
- All qualification codes must exist in the system.
- Resource code uniqueness is enforced at database level.
- All changes are audited with timestamp.

---

## 5. Design

### 5.1 Realization

The implementation follows a layered DDD architecture:

**ResourceController** (WebApi)  
↓ calls  
**ResourceService** (Application)  
↓ uses  
**ResourceRepository** (Infrastructure)  
↓ persists  
**Resource Aggregate** (Domain)  
↓ stored in  
**ApplicationDbContext** (Infrastructure)

### 5.2 C4+1 Views

Diagrams organized by abstraction level (C1–C4) and architectural views:

**C1 Context (Most Abstract)**
- Scenario View: [Use Cases](C4/level-1/scenario-view/use-case.svg)
- Logical View: [Components](C4/level-1/logical-view/components.svg)
- Process View: [Create SSD](C4/level-1/process-view/ssd-create.svg), [Update SSD](C4/level-1/process-view/ssd-update.svg), [Deactivate SSD](C4/level-1/process-view/ssd-deactivate.svg)

**C2 Containers**
- Scenario View: [Use Cases](C4/level-2/scenario-view/use-case.svg)
- Logical View: [Components](C4/level-2/logical-view/components.svg)
- Process View: [Create SD](C4/level-2/process-view/ssd-create.svg), [Update SD](C4/level-2/process-view/ssd-update.svg), [Deactivate SD](C4/level-2/process-view/ssd-deactivate.svg)
- Implementation View: [Packages](C4/level-2/implementation-view/packages.svg)

**C3 Components**
- Logical View: [Components](C4/level-3/logical-view/components.svg)
- Process View: [Create SD](C4/level-3/process-view/ssd-create.svg), [Update SD](C4/level-3/process-view/ssd-update.svg), [Deactivate SD](C4/level-3/process-view/ssd-deactivate.svg)
- Implementation View: [Packages](C4/level-3/implementation-view/packages.svg)
- Physical View: [Deployment](C4/level-3/physical-view/deployment.svg)

**C4 Code (Most Detailed)**
- Logical View: [Components](C4/level-4/logical-view/components.svg)
- Process View: [Create SD](C4/level-4/process-view/ssd-create.svg), [Update SD](C4/level-4/process-view/ssd-update.svg), [Deactivate SD](C4/level-4/process-view/ssd-deactivate.svg)
- Implementation View: [Classes](C4/level-4/implementation-view/classes.svg)
- Physical View: [Deployment](C4/level-4/physical-view/deployment.svg)

### 5.3 Applied Patterns

- DDD Aggregate (Resource)
- Repository + Unit of Work
- Validator for qualification codes
- DTO mapping between API and domain
- Soft delete pattern (deactivation preserves data)

### 5.4 Acceptance Tests

| Test | Description                         | Criteria                                           |
| ---- | ----------------------------------- | -------------------------------------------------- |
| T1   | Create Resource                     | Returns Resource DTO with status Active            |
| T2   | Create with invalid code            | BusinessRuleValidationException is raised          |
| T3   | Create with invalid qualifications  | BusinessRuleValidationException is raised          |
| T4   | Update Resource                     | Returns updated Resource DTO                       |
| T5   | Deactivate Resource                 | Resource status changed to Inactive                |
| T6   | Search by code                      | Returns matching resources                         |
| T7   | Filter by status                    | Returns only resources with specified status       |

---

## 6. API Endpoints

### Main Endpoints

- `GET /api/resources` — List all resources, with search and filter capabilities
- `GET /api/resources/{id}` — Get details of a specific resource
- `POST /api/resources` — Create a new resource
- `PUT /api/resources/{id}` — Update an existing resource
- `PATCH /api/resources/{id}/status` — Update the status of a resource (e.g., deactivate/reactivate)
- `GET /api/resources/search?code=...&kind=...&status=...` — Search and filter resources by various criteria

### Resource Model

| Field                     | Type                          | Validation & Comments                                                                 |
|---------------------------|-------------------------------|---------------------------------------------------------------------------------------|
| Id                        | int                           | Auto-generated                                                                        |
| Code                      | string                        | Required, Unique, Alphanumeric (e.g., "STS01", "TRK-A5")                              |
| Description               | string                        | Required                                                                              |
| Kind                      | string (enum)                 | Required. Allowed: `Crane_Fixed`, `Crane_Mobile`, `Truck`, `Other`                    |
| OperationalCapacity       | string                        | Required. Type-dependent description (e.g., "50 containers/hour", "2 containers/trip")|
| AssignedArea              | string?                       | Optional. The area the resource is primarily assigned to (e.g., "Dock A", "Yard B")   |
| Status                    | string (enum)                 | Required. Allowed: `Active`, `Inactive`, `UnderMaintenance`                           |
| SetupTimeMinutes          | int                           | Required, must be >= 0. Time needed to prepare the resource for operation.            |
| RequiredQualificationCodes| List\<string>                 | List of qualification codes (e.g., ["STS_OP", "TRK_DRV"]) required to operate this resource. References `Qualification` entity. |

### Example Request (Create)

```json
POST /api/resources
{
  "code": "STS01",
  "description": "Ship-to-Shore Crane at Dock A",
  "kind": "Crane_Fixed",
  "assignedArea": "Dock A",
  "setupTimeMinutes": 30,
  "requiredQualificationCodes": ["STS_OP"],
  "containersPerHour": 3,
  "containersPerTrip": null,
  "averageSpeedKmPerHour": null,
  "capacityDescription": null
}
```

### Example Response (Success)

```json
201 Created
{
  "id": 1,
  "code": "STS01",
  "description": "Ship-to-Shore Crane at Dock A",
  "kind": "Crane_Fixed",
  "operationalCapacity": "40 containers/hour",
  "assignedArea": "Dock A",
  "status": "Active",
  "setupTimeMinutes": 30,
  "requiredQualificationCodes": ["STS_OP"]
}
```

### Example Request (Search/Filter)

```
GET /api/resources/search?kind=Crane_Fixed&status=Active
```

### Example Response (Search/Filter)

```json
200 OK
[
  {
    "id": 1,
    "code": "STS01",
    "description": "Ship-to-Shore Crane at Dock A",
    "kind": "Crane_Fixed",
    "operationalCapacity": "40 containers/hour",
    "assignedArea": "Dock A",
    "status": "Active",
    "setupTimeMinutes": 30,
    "requiredQualificationCodes": ["STS_OP"]
  },
  {
    "id": 3,
    "code": "STS02",
    "description": "Ship-to-Shore Crane at Dock B",
    "kind": "Crane_Fixed",
    "operationalCapacity": "45 containers/hour",
    "assignedArea": "Dock B",
    "status": "Active",
    "setupTimeMinutes": 25,
    "requiredQualificationCodes": ["STS_OP"]
  }
]
```

### Example Request (Update Status - Deactivate)

```json
PATCH /api/resources/1/status
{
  "status": "Inactive"
}
```

### Example Response (Update Status)
```
204 No Content
```

---

## 7. Error Handling

- If required fields are missing or invalid (e.g., duplicate code, invalid kind), the API returns a 400 Bad Request with details.
- Attempting to update a non-existent resource returns 404 Not Found.
- If a referenced qualification code does not exist, the API returns a 400 Bad Request indicating the invalid qualification.

---

## 8. Testing

- Functionality can be tested via API endpoints using tools like Postman or Scalar.
- Unit tests should cover domain and service logic and data validation.
- Integration tests should verify the interaction with the Qualifications service.

---

## 9. Usage

This functionality ensures that all physical resources are properly cataloged and managed, providing the foundational data required for intelligent scheduling and resource allocation algorithms in subsequent sprints. It directly supports the goal of efficient and sustainable port operations by ensuring the right resources are available and correctly assigned.