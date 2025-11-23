# US 2.2.8 — Create/Submit Vessel Visit Notifications (Sprint B Documentation)

> **Sprint B Architecture Documentation**  
> This directory contains the C4+1 architectural views for US 2.2.8, refactored to include UI-inclusive System Sequence Diagrams (SSDs) across all abstraction levels, following the monochrome styling pattern established in Sprint B.

## Overview

A **Shipping Agent Representative** creates and submits **Vessel Visit Notifications (VVN)** to inform the Port Authority of planned vessel arrivals, departures, and cargo operations. This user story covers the complete end-to-end flow from UI interaction through backend processing.

### Key Scenarios

1. **Create VVN**: Representative fills in vessel details, cargo manifests, and crew information via the frontend, which is validated and persisted by the backend.
2. **Submit VVN**: Representative submits a completed VVN for Port Authority review, triggering status validation and state transition.

---

## Architecture Documentation

The system architecture is documented using the **C4+1 model** across 4 levels of abstraction. Each level includes **Process View** diagrams showing the interaction flows for both scenarios.

### Level 1 - Context (System Level)
High-level view showing the user interacting with the Port Management System as a black box.

**Process View:**
- [Create VVN](level-1/process-view/ssd-create-vvn.puml) - User initiates vessel visit creation
- [Submit VVN](level-1/process-view/ssd-submit-vvn.puml) - User submits VVN for review

**Participants:** User, Port Management System

---

### Level 2 - Container (Application Level)
Shows the separation between frontend (SPA), backend (API), and database containers.

**Process View:**
- [Create VVN](level-2/process-view/ssd-create-vvn.puml) - SPA → Backend API → Database interaction
- [Submit VVN](level-2/process-view/ssd-submit-vvn.puml) - Complete submit flow with validation

**Participants:** User, SPA (Single Page App), Backend API, Database

**Key Details:**
- Client-side form validation in SPA
- REST API communication with JWT authentication
- Backend validation (vessel existence, ISO 6346 container IDs, dates)
- Database persistence with transaction management

---

### Level 3 - Component (Module Level)
Shows detailed component interactions including React components, services, controllers, and repositories.

**Process View:**
- [Create VVN](level-3/process-view/ssd-create-vvn.puml) - Component-level create flow
- [Submit VVN](level-3/process-view/ssd-submit-vvn.puml) - Component-level submit flow with error scenarios

**Frontend Components:**
- `VesselVisitFormDialog` (React) - Create VVN form
- `VesselVisitDetailsPage` (React) - View and submit VVN
- `VesselVisitService` (Frontend) - API communication layer

**Backend Components:**
- `VesselVisitController` - REST API endpoints
- `VesselVisitService` - Application orchestration
- `VesselRepository` - Vessel data access
- `VesselVisitRepository` - VVN persistence
- `ContainerRepository` - Container data access

**Key Details:**
- Authorization checks (JWT claims)
- Domain aggregate creation and validation
- Repository pattern with Unit of Work
- Alt/else flows for error scenarios (vessel not found, Hazmat without crew)

---

### Level 4 - Code (Implementation Level)
Highly detailed sequence diagrams showing actual code-level implementation with method calls, validation logic, and database queries.

**Process View:**
- [Create VVN](level-4/process-view/sd-create-vvn.puml) - Detailed sequence diagram with code snippets
- [Submit VVN](level-4/process-view/sd-submit-vvn.puml) - Detailed submit flow with domain logic

**Key Implementation Details:**

#### Create VVN (Level 4)
- Form state management in React (`useState`)
- JWT extraction and authorization (`User.FindFirstValue`)
- Domain aggregate creation (`new VesselVisitNotification(...)`)
- Container ID validation (ISO 6346:2022 with check digit)
- Entity Framework Core includes and transactions
- DTO mapping

#### Submit VVN (Level 4)
- Confirmation dialog before submission
- Row-level locking (`FOR UPDATE`)
- Domain method `vesselVisit.Submit()` with business rules:
  - Status must be `InProgress`
  - Hazmat cargo requires crew information
  - State transition to `Submitted`
  - Timestamp update for audit
- Optimistic concurrency control
- Error handling (400, 422, 403, 404)
- Frontend state update and UI refresh

---

## Styling and Conventions

All diagrams follow the **monochrome** styling established in Sprint B:

```plantuml
skinparam monochrome true
skinparam packageStyle rectangle
skinparam shadowing false
```

This ensures consistency across all architectural documentation in Sprint B.

---

## Business Rules

**Domain-Level Validations (enforced by `VesselVisitNotification` aggregate):**
1. `imoNumber`, `estimatedArrival`, and `estimatedDeparture` are mandatory
2. `estimatedDeparture > estimatedArrival`
3. Container IDs must be unique per manifest and comply with ISO 6346:2022 format
4. Maximum 2 cargo manifests (1 Loading + 1 Unloading)
5. No duplicate manifest types allowed
6. Only VVNs with status `InProgress` can be modified
7. **Status transitions:**
   - `InProgress` → `Submitted` ✓ (via `Submit()` method)
   - `Submitted` → `InProgress` ✗ (cannot revert)
   - `Approved` or `Rejected` → any ✗ (terminal states)
8. If any container has `cargoType = Hazmat`, crew information must be provided before submission
9. Container positions (bay, row, tier) must all be positive integers (> 0)

**Service-Level Validations:**
- `imoNumber` must reference an existing vessel in the system
- User must be authenticated (valid JWT)
- User must have `ShippingAgentRepresentative` role
- User can only submit VVNs they created (authorization check)

---

## Data Model

### Vessel Visit Notification (VesselVisit)

| Field | Type | Validation & Comments |
|--------|------|------------------------|
| `id` | int | Auto-generated (primary key) |
| `imoNumber` | string | Required; format 'IMO XXXXXXX'; references existing vessel |
| `estimatedArrival` | DateTimeOffset | Required; ETA with timezone |
| `estimatedDeparture` | DateTimeOffset | Required; must be later than `estimatedArrival` |
| `status` | enum(`InProgress`, `Submitted`, `Approved`, `Rejected`) | Default = `InProgress` |
| `crewMembers` | IReadOnlyCollection<CrewMember> | Optional; mandatory if any cargo is Hazmat |
| `cargoManifests` | IReadOnlyCollection<CargoManifest> | 0-2 manifests (max 1 Loading + max 1 Unloading) |
| `createdBy` | int (User ID) | Required; validated to ensure user exists and is active |
| `createdAt` | DateTime | Auto-generated (UTC) |
| `updatedAt` | DateTime | Auto-updated on every modification (UTC) |

### Cargo Manifest

| Field | Type | Validation & Comments |
|--------|------|------------------------|
| `id` | int | Auto-generated |
| `manifestType` | enum(`Loading`, `Unloading`) | Required; defines cargo direction |
| `containers` | IReadOnlyCollection<Container> | Required; ≥ 1 container; unique IDs |
| `vesselVisitId` | int (FK) | Auto-set by aggregate |

### Container

| Field | Type | Validation & Comments |
|--------|------|------------------------|
| `id` | int | Auto-generated |
| `containerID` | ContainerID (Value Object) | ISO 6346:2022: `^[A-Z]{3}U\d{7}$` with check digit |
| `cargoDescription` | string | Required short text |
| `cargoType` | enum(`General`, `Reefer`, `Hazmat`, `Oversized`, `Electronics`, `Other`) | Required |
| `bay` | int | Required; > 0 |
| `row` | int | Required; > 0 |
| `tier` | int | Required; > 0 |
| `cargoManifestId` | int (FK) | Auto-set |

### Crew Member

| Field | Type | Validation & Comments |
|--------|------|------------------------|
| `name` | string | Required |
| `citizenID` | CitizenID (Value Object) | Required; alphanumeric, max 20 chars, uppercase |
| `nationality` | string | Required |

---

## API Endpoints

| Method | Endpoint | Description |
|---------|-----------|-------------|
| `GET` | `/api/vessel-visits` | List all VVNs for the logged-in representative |
| `GET` | `/api/vessel-visits/{id}` | Retrieve a specific VVN with manifests and crew |
| `POST` | `/api/vessel-visits` | **Create** a new VVN (status = `InProgress`) |
| `PATCH` | `/api/vessel-visits/{id}` | Update an `InProgress` VVN |
| `POST` | `/api/vessel-visits/{id}/submit` | **Submit** the VVN (status → `Submitted`) |
| `POST` | `/api/vessel-visits/{id}/cargo-manifests` | Add a cargo manifest to a VVN |
| `DELETE` | `/api/vessel-visits/{id}/cargo-manifests/{type}` | Remove a cargo manifest |
| `POST` | `/api/vessel-visits/{id}/crew-members` | Add crew member(s) |

---

## Error Handling

| Status Code | Scenario | Example |
|-------------|----------|---------|
| `400 Bad Request` | Missing fields, invalid dates, duplicate manifest type | `{ "error": "Estimated departure must be after arrival" }` |
| `403 Forbidden` | User attempting to edit/submit VVN they don't own | `{ "error": "Not authorized to submit this VVN" }` |
| `404 Not Found` | Vessel with specified IMO number not found | `{ "error": "Vessel with IMO 9074729 not found" }` |
| `422 Unprocessable Entity` | Invalid ISO 6346 container ID, Hazmat without crew | `{ "error": "Crew information is mandatory when handling hazardous cargo" }` |
| `409 Conflict` | Attempt to submit already submitted VVN | `{ "error": "Cannot submit VVN with status Submitted" }` |

---

## Applied Patterns

- **DDD Aggregate Pattern**: `VesselVisitNotification` is the aggregate root ensuring consistency
- **Repository Pattern**: Abstracts data persistence
- **Unit of Work Pattern**: Manages transactions
- **Value Object Pattern**: `ContainerID`, `CitizenID` encapsulate validation
- **DTO Pattern**: Separates API contracts from domain models
- **Service Layer Pattern**: Orchestrates business operations
- **Dependency Injection**: Loose coupling between layers

---

## Dependencies

- **US 2.2.2 – Vessel Registration**: Vessels must exist before creating VVN
- **US 2.2.5 / 2.2.6 – Shipping Agent Management**: Defines authorized users
- **US 2.2.7 – Review and Approval of VVN**: Triggered after submission
- **US 3.2.1 – IAM Authentication**: JWT-based authentication required

---

## References

- **Sprint A US2.2.8**: [Original backend-focused documentation](../../Sprint_A/US2.2.8/readme.md)
- **ISO 6346:2022**: Freight containers — Coding, identification and marking
- **C4 Model**: [https://c4model.com/](https://c4model.com/)

---

## Notes

This documentation represents the **Sprint B refactoring** of US 2.2.8, which differs from the Sprint A version in the following ways:

1. **UI-Inclusive Diagrams**: All levels now show frontend (SPA, React components) interacting with backend
2. **Monochrome Styling**: Consistent with Sprint B architectural documentation standards
3. **Enhanced Process Views**: More detailed flows including error scenarios and validation logic
4. **Level 4 Code Details**: Added implementation-level sequence diagrams with actual code snippets

The functional requirements and business rules remain identical to Sprint A; only the architectural documentation style has evolved.
