# US 2.2.13 — Qualification Management (Sprint B Documentation)

> **Sprint B Architecture Documentation**  
> This directory contains the C4+1 architectural views for US 2.2.13, refactored to include UI-inclusive System Sequence Diagrams (SSDs) across all abstraction levels, following the monochrome styling pattern established in Sprint B.

## Overview

A **Logistics Operator** manages **qualifications** (skills and certifications) within the Port Management System. These qualifications represent required competencies for port operations and must be registered before being assigned to staff members or resources.

### Key Scenarios

1. **Create Qualification**: Operator registers a new qualification with unique code and descriptive name
2. **Update Qualification**: Operator modifies qualification code or name while preserving uniqueness

---

## Architecture Documentation

The system architecture is documented using the **C4+1 model** across 4 levels of abstraction. Each level includes **Process View** diagrams showing the interaction flows for both scenarios.

### Level 1 - Context (System Level)
High-level view showing the operator interacting with the Port Management System.

**Process View:**
- [Create Qualification](level-1/process-view/ssd-create-qualification.puml) - Operator registers new qualification
- [Update Qualification](level-1/process-view/ssd-update-qualification.puml) - Operator updates qualification details

**Participants:** Logistics Operator, Port Management System

---

### Level 2 - Container (Application Level)
Shows the separation between frontend (SPA), backend (API), and database containers.

**Process View:**
- [Create Qualification](level-2/process-view/ssd-create-qualification.puml) - SPA → Backend → Database for creation
- [Update Qualification](level-2/process-view/ssd-update-qualification.puml) - Fetch, modify, and persist updates with code uniqueness check

**Participants:** User, SPA (Single Page App), Backend API, Database

**Key Details:**
- Client-side form validation
- REST API with JWT authentication
- Code uniqueness enforcement (critical to prevent duplicates)
- Timestamp tracking for audit trail

---

### Level 3 - Component (Module Level)
Shows detailed component interactions including React components, services, controllers, and repositories.

**Process View:**
- [Create Qualification](level-3/process-view/ssd-create-qualification.puml) - Component-level create flow
- [Update Qualification](level-3/process-view/ssd-update-qualification.puml) - Complex update flow with code change validation

**Frontend Components:**
- `QualificationFormDialog` (React) - Create qualification form
- `QualificationDetailsPage` (React) - View and edit qualification
- `QualificationService` (Frontend) - API communication layer

**Backend Components:**
- `QualificationsController` - REST API endpoints
- `QualificationService` - Application orchestration
- `QualificationRepository` - Qualification persistence

**Key Details:**
- Authorization checks (JWT)
- Domain entity creation (`Qualification`)
- Code uniqueness check before insert/update
- Row-level locking for updates
- Separate logic for code-changed vs code-unchanged scenarios

---

### Level 4 - Code (Implementation Level)
Highly detailed sequence diagrams with actual code-level implementation.

**Process View:**
- [Create Qualification](level-4/process-view/sd-create-qualification.puml) - Complete implementation with code
- [Update Qualification](level-4/process-view/sd-update-qualification.puml) - Complex update with uniqueness validation

**Key Implementation Details:**

#### Create Qualification (Level 4)
- Form state management with React hooks
- JWT-based authorization
- Code uniqueness check before insert
- Domain entity creation with `QualificationId` (Guid-based value object)
- EF Core persistence with unique index on Code column
- Timestamp auto-generation (CreatedAt, UpdatedAt)

#### Update Qualification (Level 4)
- Fetch qualification with row-level locking (`FOR UPDATE`)
- Code change detection
- If code changed: check uniqueness (excluding current qualification)
- If code unchanged: update name only
- Domain method `qualification.Update(code, name)`
- UpdatedAt timestamp refresh
- Optimistic concurrency control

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

**Domain-Level Validations (enforced by `Qualification` entity):**
1. `Code` and `Name` are required (not null or whitespace)
2. `Code` must be unique across all qualifications
3. `Code` format: alphanumeric, uppercase, underscores (e.g., "STS_CRANE_OP", "TRUCK_DRIVER")
4. Timestamps auto-generated and maintained

**Service-Level Validations:**
- Code uniqueness checked before create and update operations
- When updating, uniqueness check excludes current qualification (`Id != ?`)
- All changes audited with timestamps (CreatedAt, UpdatedAt)

---

## Data Model

### Qualification (Entity)

| Field | Type | Validation & Comments |
|--------|------|------------------------|
| `Id` | QualificationId (Guid) | Auto-generated unique identifier (value object) |
| `Code` | string (max 50) | Required, unique; format: alphanumeric, uppercase, underscores; e.g., "STS_CRANE_OP" |
| `Name` | string (max 200) | Required; descriptive name; e.g., "STS Crane Operator" |
| `CreatedAt` | DateTime | Auto-generated (UTC); timestamp of creation |
| `UpdatedAt` | DateTime | Auto-updated on modification (UTC) |

**EF Core Configuration:**
- QualificationId is value object (converted to/from Guid)
- Unique index on Code column (prevents duplicates)
- CreatedAt and UpdatedAt automatically tracked

---

## API Endpoints

| Method | Endpoint | Description |
|---------|-----------|-------------|
| `GET` | `/api/qualifications` | List all qualifications with optional search filters |
| `GET` | `/api/qualifications/{id}` | Retrieve specific qualification by ID |
| `POST` | `/api/qualifications` | **Create** a new qualification |
| `PUT` | `/api/qualifications/{id}` | **Update** existing qualification (code and/or name) |
| `GET` | `/api/qualifications?code={code}&name={name}` | Search qualifications by code or name (partial match) |

---

## Example API Usage

### Create Qualification

**Request:**
```json
POST /api/qualifications
Authorization: Bearer {token}
{
  "code": "STS_CRANE_OP",
  "name": "STS Crane Operator"
}
```

**Response:**
```json
201 Created
Location: /api/qualifications/3fa85f64-5717-4562-b3fc-2c963f66afa6
{
  "id": "3fa85f64-5717-4562-b3fc-2c963f66afa6",
  "code": "STS_CRANE_OP",
  "name": "STS Crane Operator",
  "createdAt": "2025-11-23T14:  30:00Z",
  "updatedAt": "2025-11-23T14:30:00Z"
}
```

### Update Qualification

**Request:**
```json
PUT /api/qualifications/3fa85f64-5717-4562-b3fc-2c963f66afa6
Authorization: Bearer {token}
{
  "id": "3fa85f64-5717-4562-b3fc-2c963f66afa6",
  "code": "STS_CRANE_OPERATOR",
  "name": "Ship-to-Shore Crane Operator"
}
```

**Response:**
```json
200 OK
{
  "id": "3fa85f64-5717-4562-b3fc-2c963f66afa6",
  "code": "STS_CRANE_OPERATOR",
  "name": "Ship-to-Shore Crane Operator",
  "createdAt": "2025-11-23T14:30:00Z",
  "updatedAt": "2025-11-23T15:45:00Z"
}
```

---

## Error Handling

| Status Code | Scenario | Example |
|-------------|----------|---------|
| `400 Bad Request` | Missing code or name | `{ "error": "Code is required" }` |
| `404 Not Found` | Qualification with specified ID not found | `{ "error": "Qualification with ID '...' not found" }` |
| `409 Conflict` | Duplicate qualification code | `{ "error": "Qualification with code 'STS_CRANE_OP' already exists" }` |

---

## Applied Patterns

- **DDD Entity Pattern**: `Qualification` is an entity with identity (Guid) and lifecycle
- **Repository Pattern**: Abstracts data persistence (`IQualificationRepository`)
- **Unit of Work Pattern**: Manages transactions
- **Value Object Pattern**: `QualificationId` encapsulates Guid identifier
- **DTO Pattern**: Separates API contracts from domain
- **Service Layer Pattern**: Orchestrates operations
- **Dependency Injection**: Loose coupling across layers

---

## Code Uniqueness Strategy

**Why Uniqueness Matters:**
- Qualifications are referenced by staff members and resources by their `Code`
- Duplicate codes would create ambiguity in assignments
- System integrity depends on unique, stable qualification identifiers

**Implementation:**

1. **Application Level Check**:
   ```csharp
   var existing = await repository.GetByCodeAsync(dto.Code);
   if (existing != null)
     throw new QualificationAlreadyExistsException();
   ```

2. **Database Level Constraint**:
   ```sql
   CREATE UNIQUE INDEX IX_Qualifications_Code ON Qualifications(Code);
   ```

3. **Update Scenario**:
   - If code unchanged: No uniqueness check needed
   - If code changed: Check uniqueness excluding current qualification
     ```csharp
     var conflict = await context.Qualifications
       .Where(q => q.Code == newCode && q.Id != currentId)
       .AnyAsync();
     ```

**Benefits:**
- Application-level check provides clear error messages
- Database constraint prevents race conditions
- Two-layer validation ensures data integrity

---

## Differences from US 2.2.12

While both US 2.2.12 (Resources) and US 2.2.13 (Qualifications) involve create/update operations, there are key differences:

| Aspect | US 2.2.12 (Resources) | US 2.2.13 (Qualifications) |
|--------|----------------------|---------------------------|
| **Code Mutability** | Immutable after creation | **Can be changed** (with uniqueness check) |
| **Complexity** | High (polymorphic capacity, qualifications) | Low (simple code + name) |
| **Deactivation** | Soft delete pattern | No deactivation (qualifications persist) |
| **Cross-References** | Validates qualification codes | Referenced by staff/resources |
| **Entity Type** | Aggregate root | Simple entity |

---

## Dependencies

- **US 2.2.11 – Staff Management**: Staff members reference qualifications by code
- **US 2.2.12 – Physical Resources Management**: Resources require qualification codes

---

## References

- **Sprint A US2.2.13**: [Original backend-focused documentation](../../Sprint_A/US2.2.13/readme.md)
- **C4 Model**: [https://c4model.com/](https://c4model.com/)

---

## Notes

This documentation represents the **Sprint B refactoring** of US 2.2.13, which differs from Sprint A in:

1. **UI-Inclusive Diagrams**: All levels show frontend (SPA, React components) + backend
2. **Monochrome Styling**: Consistent with Sprint B standards
3. **Enhanced Process Views**: Detailed flows including code change scenarios
4. **Level 4 Code Details**: Implementation-level diagrams with actual code

The functional requirements and business rules remain identical to Sprint A.

---

## Usage Flow

1. **Create Qualification**: Operator creates new qualification (e.g., "STS_CRANE_OP" → "STS Crane Operator")
2. **Assign to Staff/Resources**: Qualification can now be assigned to staff members (US 2.2.11) or resources (US 2.2.12)
3. **Update Qualification**: Operator can update code or name; system validates uniqueness
4. **Search Qualifications**: Operator can search by code or name for efficient management

This functionality maintains a consistent catalog of skills and certifications, ensuring that only valid qualifications are assigned to staff and resources, forming the foundation for workforce management and resource capability tracking in port operations.
