# US 2.2.12 — Physical Resources Management (Sprint B Documentation)

> **Sprint B Architecture Documentation**  
> This directory contains the C4+1 architectural views for US 2.2.12, refactored to include UI-inclusive System Sequence Diagrams (SSDs) across all abstraction levels, following the monochrome styling pattern established in Sprint B.

## Overview

A **Logistics Operator** manages **physical resources** (cranes, trucks, and other equipment) within the Port Management System. This user story covers the complete lifecycle management of resources including creation, updating, and deactivation (soft delete).

### Key Scenarios

1. **Create Resource**: Operator registers a new physical resource with complete specifications
2. **Update Resource**: Operator modifies resource details, qualifications, or capacity
3. **Deactivate Resource**: Operator marks a resource as inactive while preserving historical data

---

## Architecture Documentation

The system architecture is documented using the **C4+1 model** across 4 levels of abstraction. Each level includes **Process View** diagrams showing the interaction flows for all three scenarios.

### Level 1 - Context (System Level)
High-level view showing the operator interacting with the Port Management System.

**Process View:**
- [Create Resource](level-1/process-view/ssd-create-resource.puml) - Operator registers new resource
- [Update Resource](level-1/process-view/ssd-update-resource.puml) - Operator updates resource details
- [Deactivate Resource](level-1/process-view/ssd-deactivate-resource.puml) - Operator deactivates resource

**Participants:** Logistics Operator, Port Management System

---

### Level 2 - Container (Application Level)
Shows the separation between frontend (SPA), backend (API), and database containers.

**Process View:**
- [Create Resource](level-2/process-view/ssd-create-resource.puml) - SPA → Backend → Database for creation
- [Update Resource](level-2/process-view/ssd-update-resource.puml) - Fetch, modify, and persist updates
- [Deactivate Resource](level-2/process-view/ssd-deactivate-resource.puml) - Soft delete implementation

**Participants:** User, SPA (Single Page App), Backend API, Database

**Key Details:**
- Client-side form validation
- REST API with JWT authentication
- Qualification code validation via cross-aggregate reference
- Code uniqueness enforcement
- Soft delete pattern (no data deletion)

---

### Level 3 - Component (Module Level)
Shows detailed component interactions including React components, services, controllers, and repositories.

**Process View:**
- [Create Resource](level-3/process-view/ssd-create-resource.puml) - Component-level create flow
- [Update Resource](level-3/process-view/ssd-update-resource.puml) - Complete update cycle with validation
- [Deactivate Resource](level-3/process-view/ssd-deactivate-resource.puml) - Soft delete with UI state updates

**Frontend Components:**
- `ResourceFormDialog` (React) - Create resource form
- `ResourceDetailsPage` (React) - View, edit, and deactivate resource
- `ResourceService` (Frontend) - API communication layer

**Backend Components:**
- `ResourceController` - REST API endpoints
- `ResourceService` - Application orchestration
- `QualificationService` - Validates qualification codes exist
- `ResourceRepository` - Resource persistence
- `UnitOfWork` - Transaction management

**Key Details:**
- Authorization checks (JWT)
- Domain aggregate creation (`Resource`)
- Qualification validation across aggregates
- Code uniqueness check
- Polymorphic `OperationalCapacity` handling (varies by resource kind)
- Row-level locking for updates
- Soft delete preserves all data

---

### Level 4 - Code (Implementation Level)
Highly detailed sequence diagrams with actual code-level implementation.

**Process View:**
- [Create Resource](level-4/process-view/sd-create-resource.puml) - Complete implementation with code
- [Update Resource](level-4/process-view/sd-update-resource.puml) - Fetch-update pattern with locking
- [Deactivate Resource](level-4/process-view/sd-deactivate-resource.puml) - Soft delete implementation

**Key Implementation Details:**

#### Create Resource (Level 4)
- Form state management with React hooks
- JWT-based authorization
- Qualification validation via `QualificationService`
- Code uniqueness check
- Polymorphic `OperationalCapacity` creation (varies by Kind):
  - `Crane_Fixed` / `Crane_Mobile`: `CraneCapacity` (containers/hour)
  - `Truck`: `TruckCapacity` (containers/trip, avg speed)
  - `Other`: `GenericCapacity` (free-text description)
- Domain aggregate creation with validation
- EF Core persistence with owned entities

#### Update Resource (Level 4)
- Fetch resource with row-level locking (`FOR UPDATE`)
- Code immutability (cannot be changed)
- Qualification code re-validation
- Polymorphic capacity update when Kind changes
- Optimistic concurrency control
- Entity state modification tracking

#### Deactivate Resource (Level 4)
- Confirmation dialog before deactivation
- Domain method `resource.Deactivate()`
- Status validation (cannot deactivate already inactive)
- **Soft delete**: UPDATE operation, NO DELETE
- All data preserved in database
- UI state updates (hide Deactivate, show Reactivate button)
- Historical data retention for audit and compliance

---

## Styling and Conventions

All diagrams follow the **monochrome** styling established in Sprint B:

```plantuml
skinparam monochrome true
skinparam packageStyle rectangle
skinparam shadowing false
```

---

## Business Rules

**Domain-Level Validations (enforced by `Resource` aggregate):**
1. `Code` must be unique and alphanumeric
2. `Description`, `Kind`, `OperationalCapacity`, `Status`, and `SetupTimeMinutes` are required
3. `SetupTimeMinutes` must be >= 0
4. `Kind` must be valid enum: `Crane_Fixed`, `Crane_Mobile`, `Truck`, `Other`
5. `Status` must be valid enum: `Active`, `Inactive`, `UnderMaintenance`
6. When deactivating, data is preserved (soft delete pattern)
7. `OperationalCapacity` format depends on `Kind`:
   - Cranes: containers per hour (integer)
   - Trucks: containers per trip + average speed (km/h)
   - Other: free-text description
8. Qualification codes must reference valid qualifications

**Service-Level Validations:**
- All qualification codes must exist in the system (validated via `QualificationService`)
- Resource code uniqueness enforced at database level
- All changes timestamped for audit trail
- Code is immutable after creation

---

## Data Model

### Resource (Aggregate Root)

| Field | Type | Validation & Comments |
|--------|------|------------------------|
| `Id` | int | Auto-generated (primary key) |
| `Code` | ResourceCode (Value Object) | Required, unique, alphanumeric (e.g., "STS01", "TRK-A5"); **immutable** after creation |
| `Description` | string | Required (e.g., "Ship-to-Shore Crane at Dock A") |
| `Kind` | enum(`Crane_Fixed`, `Crane_Mobile`, `Truck`, `Other`) | Required; determines capacity structure |
| `OperationalCapacity` | OperationalCapacity (polymorphic) | Required; format depends on Kind |
| `AssignedArea` | string (nullable) | Optional (e.g., "Dock A", "Yard B") |
| `Status` | enum(`Active`, `Inactive`, `UnderMaintenance`) | Required; default = `Active` |
| `SetupTimeMinutes` | int | Required; must be >= 0 |
| `RequiredQualificationCodes` | List<string> | List of qualification codes required to operate this resource |
| `CreatedAt` | DateTime | Auto-generated (UTC) |
| `UpdatedAt` | DateTime | Auto-updated on modification (UTC) |

### OperationalCapacity (Polymorphic Value Object)

Varies by resource `Kind`:

| Kind | Type | Fields |
|------|------|--------|
| `Crane_Fixed` | `CraneCapacity` | `ContainersPerHour` (int) |
| `Crane_Mobile` | `CraneCapacity` | `ContainersPerHour` (int) |
| `Truck` | `TruckCapacity` | `ContainersPerTrip` (int), `AverageSpeedKmPerHour` (decimal) |
| `Other` | `GenericCapacity` | `CapacityDescription` (string) |

**EF Core Storage:**
- Stored as owned entity with discriminator column
- Different JSON structure per Kind
- When Kind changes, capacity type changes

---

## API Endpoints

| Method | Endpoint | Description |
|---------|-----------|-------------|
| `GET` | `/api/resources` | List all resources with filtering (code, kind, status) |
| `GET` | `/api/resources/{id}` | Retrieve specific resource details |
| `POST` | `/api/resources` | **Create** a new resource (status = `Active`) |
| `PUT` | `/api/resources/{id}` | **Update** resource details (code immutable) |
| `PATCH` | `/api/resources/{id}/status` | **Update status** (e.g., deactivate/reactivate) |
| `GET` | `/api/resources/search?code=...&kind=...&status=...` | Search and filter resources |

---

## Example API Usage

### Create Resource

**Request:**
```json
POST /api/resources
Authorization: Bearer {token}
{
  "code": "STS01",
  "description": "Ship-to-Shore Crane at Dock A",
  "kind": "Crane_Fixed",
  "assignedArea": "Dock A",
  "setupTimeMinutes": 30,
  "requiredQualificationCodes": ["STS_OP"],
  "containersPerHour": 40
}
```

**Response:**
```json
201 Created
Location: /api/resources/1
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

### Update Resource

**Request:**
```json
PUT /api/resources/1
Authorization: Bearer {token}
{
  "description": "Ship-to-Shore Crane at Dock A (Updated)",
  "kind": "Crane_Fixed",
  "assignedArea": "Dock A",
  "setupTimeMinutes": 25,
  "requiredQualificationCodes": ["STS_OP", "CRANE_MAINT"],
  "containersPerHour": 45
}
```

**Response:**
```json
200 OK
{
  "id": 1,
  "code": "STS01",
  "description": "Ship-to-Shore Crane at Dock A (Updated)",
  "operationalCapacity": "45 containers/hour",
  "setupTimeMinutes": 25,
  "requiredQualificationCodes": ["STS_OP", "CRANE_MAINT"]
}
```

### Deactivate Resource

**Request:**
```json
PATCH /api/resources/1/status
Authorization: Bearer {token}
{
  "status": "Inactive"
}
```

**Response:**
```json
200 OK
{
  "id": 1,
  "code": "STS01",
  "status": "Inactive",
  "updatedAt": "2025-11-23T14:00:00Z"
}
```

---

## Error Handling

| Status Code | Scenario | Example |
|-------------|----------|---------|
| `400 Bad Request` | Missing fields, invalid setup time, duplicate code | `{ "error": "Setup time must be >= 0" }` |
| `404 Not Found` | Resource with specified ID not found | `{ "error": "Resource not found" }` |
| `409 Conflict` | Resource code already exists | `{ "error": "Resource with code 'STS01' already exists" }` |
| `422 Unprocessable Entity` | Invalid qualification codes | `{ "error": "Invalid qualification codes: BAD_CODE" }` |

---

## Applied Patterns

- **DDD Aggregate Pattern**: `Resource` is aggregate root ensuring consistency
- **Repository Pattern**: Abstracts data persistence (`IResourceRepository`)
- **Unit of Work Pattern**: Manages transactions
- **Value Object Pattern**: `ResourceCode`, polymorphic `OperationalCapacity`
- **DTO Pattern**: Separates API contracts from domain
- **Service Layer Pattern**: Orchestrates operations
- **Soft Delete Pattern**: Preserves data for audit (status-based deactivation)
- **Strategy Pattern**: Polymorphic `OperationalCapacity` varies by Kind

---

## Soft Delete Pattern

**Why Soft Delete?**
1. **Audit & Compliance**: Complete history of all resources for regulatory requirements
2. **Data Integrity**: Foreign key references from schedules/operations remain valid
3. **Reversibility**: Resources can be reactivated without data reconstruction
4. **Analytics**: Historical utilization analysis and capacity planning

**Implementation:**
- Deactivation sets `Status = Inactive`
- NO DELETE operations
- All data preserved: code, description, capacity, qualifications, timestamps
- Inactive resources filtered from active lists
- Can be reactivated by setting `Status = Active`

---

## Dependencies

- **US 2.2.11 – Staff Management**: Resources require staff to operate
- **US 2.2.13 – Qualifications Management**: Validates required qualification codes

---

## References

- **Sprint A US2.2.12**: [Original backend-focused documentation](../../Sprint_A/US2.2.12/readme.md)
- **C4 Model**: [https://c4model.com/](https://c4model.com/)

---

## Notes

This documentation represents the **Sprint B refactoring** of US 2.2.12, which differs from Sprint A in:

1. **UI-Inclusive Diagrams**: All levels show frontend (SPA, React components) + backend
2. **Monochrome Styling**: Consistent with Sprint B standards
3. **Enhanced Process Views**: Detailed flows including error scenarios
4. **Level 4 Code Details**: Implementation-level diagrams with actual code

The functional requirements and business rules remain identical to Sprint A.
