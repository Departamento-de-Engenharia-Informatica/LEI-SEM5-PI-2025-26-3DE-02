# US 2.2.8 — Create/Submit Vessel Visit Notifications

## 1. Context

A Shipping Agent Representative creates a Vessel Visit Notification (VVN) with the required operational data (vessel, ETA/ETD, cargo manifest, crew) and later submits it for Port Authority review. While in progress, the representative can revise data; once submitted, the VVN becomes immutable for the representative.

This user story covers the process of **creating, editing, and submitting a Vessel Visit Notification (VVN)** by an authorized **Shipping Agent Representative**. A VVN informs the Port Authority of a vessel's planned arrival, departure, and cargo details so that berthing and logistics operations can be prepared.

Each notification may include one or more **Cargo Manifests** describing containers to be unloaded or loaded. The system must validate container identifiers, ensure data consistency, and maintain a clear workflow from draft ("InProgress") to final submission ("Submitted").

### 1.1 List of Issues

**Analysis:**
- Identify entities, value objects and rules for VVN assembly and submission.
- Validate cargo manifest (e.g., ISO 6346:2022 container identifiers) and readiness to submit.
- Define aggregate boundaries and business rules.

**Design:**
- Define service and repository API for create, update, and submit operations.
- Model the flows and components in C4+1 diagrams (4 levels with multiple views).
- Design domain model following DDD principles.

**Implementation:**
- Implement `VesselVisitService` with Create, Update, and Submit operations.
- Implement `VesselVisit` aggregate root with business logic and invariants.
- Persist via `VesselVisitRepository` and `UnitOfWork`.
- Expose REST API endpoints via `VesselVisitController`.

**Test:**
- Validate create success and validation failures.
- Validate submit rules (only allowed when complete/valid).
- Test ISO 6346:2022 container ID validation.
- Test Hazmat crew requirement enforcement.
- Test manifest limit and duplicate prevention.

---

## 2. Client Clarifications

- While status is "InProgress", all VVN data can be changed/added/removed.
- After submission, no changes by the representative are allowed.
- A VVN can have at most 2 cargo manifests: one for Loading and one for Unloading (no duplicates of the same type).
- Container identifiers must comply with ISO 6346:2022 standard.
- Crew information is mandatory when handling hazardous cargo (CargoType = Hazmat).
- All state transitions and modifications are timestamped for audit trail.

---

## 3. Requirements

**As a** Shipping Agent Representative  
**I want** to create and submit a Vessel Visit Notification (VVN)  
**So that** the vessel berthing and subsequent loading/unloading operations can be scheduled and planned in a timely manner.

### Acceptance Criteria

- The Cargo Manifest data for unloading and/or loading is included.
- The system must validate that container identifiers comply with ISO 6346:2022 (format: 3 uppercase letters + 'U' + 6 digits + 1 check digit, e.g., MSKU3881445).
- Information about the crew (name, citizen ID, nationality) is **mandatory** when handling hazardous cargo (CargoType = Hazmat).
- Vessel Visit Notifications remain "InProgress" while incomplete and are editable by the agent.
- Only VVNs with status "InProgress" can be modified (edited, manifests added/removed, crew updated).
- When ready for approval, the agent must call the Submit method to change the state to "Submitted."
- Once submitted, the VVN cannot be edited or reverted to "InProgress" status.
- A VVN can have at most **2 cargo manifests**: one for Loading and one for Unloading (no duplicates of the same type).
- All submissions and state changes are timestamped (UpdatedAt) and logged for traceability.

### Dependencies / References

- **US 2.2.2 – Vessel Registration:** Vessels must exist before creating a VVN.
- **US 2.2.5 / 2.2.6 – Shipping Agent and Representative Management:** Defines authorized users.
- **US 2.2.7 – Review and Approval of VVN:** Triggered after submission.
- **US 2.2.9 – Edit VVN (in progress)** and **US 2.2.10 – View VVN Status:** Complementary features.

---

## 4. Analysis

### 4.1 Domain Model

**Entities:**
- `VesselVisitNotification` (Aggregate Root) - Manages vessel visit data, cargo manifests, crew members, and status transitions.
- `CargoManifest` - Represents loading or unloading cargo with containers.
- `Container` - Individual container with ISO 6346 identifier and cargo details.
- `CrewMember` - Crew member information (required for Hazmat cargo).

**Value Objects:**
- `ContainerID` - Validates ISO 6346:2022 format and check digit.
- `CitizenID` - Validates crew member identification.

**Enumerations:**
- `VVNStatus` (InProgress, Submitted, Approved, Rejected)
- `ManifestType` (Loading, Unloading)
- `CargoType` (General, Reefer, Hazmat, Oversized, Electronics, Other)

**Services:**
- `VesselVisitService` (Application Layer) - Orchestrates use cases and validates cross-aggregate references.
- `IVesselVisitService` - Service interface.

**Repositories:**
- `IVesselVisitRepository` (Domain Layer) - Persistence contract.
- `VesselVisitRepository` (Infrastructure Layer) - EF Core implementation.

**DTOs:**
- `CreateVesselVisitDto` - Input for creating VVN.
- `VesselVisitDto` - Output representation of VVN.
- `CargoManifestDto`, `ContainerDto`, `CrewMemberDto` - Supporting DTOs.

**Persistence:**
- `ApplicationDbContext` - EF Core DbContext with DbSets for VesselVisits, CargoManifests, Containers, CrewMembers.
- `UnitOfWork` - Manages database transactions.

### 4.2 Business Rules

**Domain-Level Validations (enforced by aggregate):**
1. `imoNumber`, `estimatedArrival`, and `estimatedDeparture` are mandatory; `estimatedDeparture > estimatedArrival`.
2. Each `containerID` must be unique per manifest and ISO 6346:2022 compliant.
3. A VVN may include **zero, one, or two Cargo Manifests** (max one Loading + max one Unloading).
4. Duplicate manifest types are not allowed (e.g., two Loading manifests).
5. Only VVNs with status `InProgress` can be modified (add/remove manifests, update times, add crew).
6. **Status transitions:**
   - `InProgress` → `Submitted` ✓ (via Submit method)
   - `InProgress` → `Approved` ✗ (must submit first)
   - `InProgress` → `Rejected` ✗ (must submit first)
   - `Submitted` → `InProgress` ✗ (cannot revert)
   - `Submitted` → `Approved` ✓ (via Approve method)
   - `Submitted` → `Rejected` ✓ (via Reject method)
   - `Approved` or `Rejected` → any ✗ (terminal states)
7. If any container has `cargoType = Hazmat`, crew information must be provided before submission.
8. Container positions (bay, row, tier) must all be positive integers (> 0).

**Service-Level Validations:**
- `imoNumber` must reference an existing vessel in the system.
- `shippingAgentRepresentativeId` must reference a valid and active ShippingAgentRepresentative.
- All changes are audited with timestamp and user ID.

---

## 5. Design

### 5.1 Realization

The implementation follows a layered DDD architecture:

**VesselVisitController** (WebApi)  
↓ calls  
**VesselVisitService** (Application)  
↓ uses  
**VesselVisitRepository** (Infrastructure)  
↓ persists  
**VesselVisit Aggregate** (Domain)  
↓ stored in  
**ApplicationDbContext** + **UnitOfWork** (Infrastructure)

### 5.2 Architecture Overview

This feature belongs to the **Port Management System backend**, implemented in ASP.NET Core and C#. The architecture follows **Domain-Driven Design (DDD)** principles with a layered approach:

- **Domain Layer:** Contains the `VesselVisit` aggregate root with encapsulated business logic, value objects (`ContainerID`, `CitizenID`), entities (`CargoManifest`, `Container`, `CrewMember`), and enums.
- **Application Layer:** `VesselVisitService` orchestrates use cases and validates cross-aggregate references (vessel, representative).
- **Infrastructure Layer:** `VesselVisitRepository` handles persistence using Entity Framework Core.
- **API Layer:** `VesselVisitController` exposes RESTful endpoints.

### 5.3 C4+1 Model Documentation

The system architecture is documented using the **C4+1 model** across 4 levels of abstraction, each with multiple views:

#### **Level 1 - Context (System Level)**
High-level view showing the system as a black box and its interactions with external actors.

- **Logical View:** `Docs/Sprint_A/US2.2.8/C4/level-1/logical-view/svg/components.svg`  
  Shows the Port Management System and its relationship with external systems.

- **Scenario View:** `Docs/Sprint_A/US2.2.8/C4/level-1/scenario-view/svg/use-case.svg`  
  Shows use cases: Create VVN, Submit VVN.

- **Process View:**
  - Create: `Docs/Sprint_A/US2.2.8/C4/level-1/process-view/svg/ssd-create.svg`
  - Submit: `Docs/Sprint_A/US2.2.8/C4/level-1/process-view/svg/ssd-submit.svg`

#### **Level 2 - Container (Application Level)**
Shows the main containers (applications) and their technologies.

- **Logical View:** `Docs/Sprint_A/US2.2.8/C4/level-2/logical-view/svg/component.svg`  
  Shows Web Application, API Application, and Database containers.

- **Implementation View:** `Docs/Sprint_A/US2.2.8/C4/level-2/implementation-view/svg/architecture.svg`  
  Shows package structure: Domain, Application, Infrastructure, WebApi.

- **Scenario View:** `Docs/Sprint_A/US2.2.8/C4/level-2/scenario-view/svg/use-case.svg`  
  Shows use cases organized by container.

- **Process View:**
  - Create: `Docs/Sprint_A/US2.2.8/C4/level-2/process-view/svg/ssd-create.svg`
  - Submit: `Docs/Sprint_A/US2.2.8/C4/level-2/process-view/svg/ssd-submit.svg`

#### **Level 3 - Component (Module Level)**
Shows the main components within each container.

- **Logical View:** `Docs/Sprint_A/US2.2.8/C4/level-3/logical-view/svg/components.svg`  
  Shows VesselVisitController, VesselVisitService, VesselVisitRepository, and Domain components.

- **Implementation View:** `Docs/Sprint_A/US2.2.8/C4/level-3/implementation-view/svg/packages.svg`  
  Shows packages with main classes: VesselVisitNotification, CargoManifest, Container, CrewMember.

- **Physical View:** `Docs/Sprint_A/US2.2.8/C4/level-3/physical-view/svg/deployment.svg`  
  Shows deployment on Web Server, Application Server, and Database Server.

- **Scenario View:** `Docs/Sprint_A/US2.2.8/C4/level-3/scenario-view/svg/use-case.svg`  
  Shows use cases organized by component with dependencies.

- **Process View:**
  - Create: `Docs/Sprint_A/US2.2.8/C4/level-3/process-view/svg/ssd-create.svg`
  - Submit: `Docs/Sprint_A/US2.2.8/C4/level-3/process-view/svg/ssd-submit.svg`

#### **Level 4 - Code (Class Level)**
Shows detailed class structure with attributes, methods, and relationships.

- **Logical View:** `Docs/Sprint_A/US2.2.8/C4/level-4/logical-view/svg/detailed-components.svg`  
  Shows detailed component diagram with responsibilities.

- **Implementation View:** `Docs/Sprint_A/US2.2.8/C4/level-4/implementation-view/svg/detailed-classes.svg`  
  Shows complete class diagram with all attributes, methods, and relationships.

- **Physical View:** `Docs/Sprint_A/US2.2.8/C4/level-4/physical-view/svg/deployment.svg`  
  Shows detailed infrastructure with DLLs (WebApi.dll, Application.dll, Infrastructure.dll) and database tables.

- **Process View:**
  - Create: `Docs/Sprint_A/US2.2.8/C4/level-4/process-view/svg/sd-create.svg`
  - Submit: `Docs/Sprint_A/US2.2.8/C4/level-4/process-view/svg/sd-submit.svg`

### 5.4 Applied Patterns

- **DDD Aggregate Pattern:** `VesselVisit` is the aggregate root that ensures consistency and enforces invariants.
- **Repository Pattern:** Abstracts data persistence with `IVesselVisitRepository`.
- **Unit of Work Pattern:** Manages database transactions.
- **Value Object Pattern:** Encapsulates validation logic (`ContainerID`, `CitizenID`).
- **DTO Pattern:** Separates API contracts from domain models.
- **Service Layer Pattern:** Orchestrates business operations and cross-aggregate validations.
- **Dependency Injection:** Loose coupling between layers.

### 5.5 Data Model

#### Vessel Visit Notification (VesselVisit)

| Field | Type | Validation & Comments |
|--------|------|------------------------|
| `id` | int | Auto-generated |
| `imoNumber` | string | Required; must match format 'IMO XXXXXXX' and reference an existing vessel |
| `estimatedArrival` | DateTimeOffset | Required; expected time of arrival with timezone |
| `estimatedDeparture` | DateTimeOffset | Required; must be later than estimatedArrival |
| `status` | enum(`InProgress`,`Submitted`,`Approved`,`Rejected`) | Default = `InProgress` |
| `crewMembers` | IReadOnlyCollection\<CrewMember> | Optional; mandatory if any cargo manifest contains Hazmat cargo |
| `cargoManifests` | IReadOnlyCollection\<CargoManifest> | 0-2 manifests (one Loading and/or one Unloading) |
| `createdBy` | int (ShippingAgentRepresentative ID) | Required; validated in service layer to ensure representative exists and is active |
| `createdAt` | DateTime | Auto-generated (UTC) |
| `updatedAt` | DateTime | Auto-updated on every modification (UTC) |

#### Cargo Manifest (CargoManifest)

| Field | Type | Validation & Comments |
|--------|------|------------------------|
| `id` | int | Auto-generated |
| `manifestType` | enum(`Loading`,`Unloading`) | Required; defines cargo direction |
| `containers` | IReadOnlyCollection\<Container> | Required; must contain ≥ 1 container; duplicate container IDs not allowed |
| `vesselVisitId` | int (FK) | Auto-set by aggregate |

#### Container

| Field | Type | Validation & Comments |
|--------|------|------------------------|
| `id` | int | Auto-generated |
| `containerID` | ContainerID (Value Object) | Must match ISO 6346:2022 pattern `^[A-Z]{3}U\d{6}\d$` |
| `cargoDescription` | string | Required short text of contents |
| `cargoType` | enum(`General`,`Reefer`,`Hazmat`,`Oversized`,`Electronics`,`Other`) | Required |
| `bay` | int | Required position (longitudinal); must be > 0 |
| `row` | int | Required position (widthwise); must be > 0 |
| `tier` | int | Required position (vertical stack); must be > 0 |
| `cargoManifestId` | int (FK) | Auto-set |

#### Crew Member (CrewMember)

| Field | Type | Validation & Comments |
|--------|------|------------------------|
| `name` | string | Required |
| `citizenID` | CitizenID (Value Object) | Required; alphanumeric, max 20 characters, uppercase |
| `nationality` | string | Required |

### 5.6 API Endpoints

| Method | Endpoint | Description |
|---------|-----------|-------------|
| `GET` | `/api/vessel-visits` | List all VVNs for the logged-in representative (filter by status, vessel, date) |
| `GET` | `/api/vessel-visits/{id}` | Retrieve a specific VVN and its cargo manifests |
| `POST` | `/api/vessel-visits` | Create a new Vessel Visit Notification (status = `InProgress`) |
| `PATCH` | `/api/vessel-visits/{id}` | Update details of an "InProgress" VVN |
| `POST` | `/api/vessel-visits/{id}/submit` | Mark the VVN as `Submitted` for Port Authority review |
| `POST` | `/api/vessel-visits/{id}/cargo-manifests` | Add a new Cargo Manifest (Loading or Unloading) to a VVN |
| `DELETE` | `/api/vessel-visits/{id}/cargo-manifests/{type}` | Remove a Cargo Manifest from an "InProgress" VVN |
| `POST` | `/api/vessel-visits/{id}/crew-members` | Add crew member(s) to a VVN |

### 5.7 Example Request (Create)

```json
POST /api/vessel-visits
{
  "imoNumber": "IMO 9074729",
  "estimatedArrival": "2025-11-10T08:00:00Z",
  "estimatedDeparture": "2025-11-11T20:00:00Z",
  "shippingAgentRepresentativeId": 123456,
  "cargoManifests": [
    {
      "manifestType": "Unloading",
      "containers": [
        {
          "containerID": "MSKU3881445",
          "cargoDescription": "Refrigerated fruit",
          "cargoType": "Reefer",
          "bay": 5,
          "row": 8,
          "tier": 3
        },
        {
          "containerID": "CMAU1234567",
          "cargoDescription": "Consumer electronics",
          "cargoType": "Electronics",
          "bay": 6,
          "row": 12,
          "tier": 2
        }
      ]
    }
  ],
  "crewMembers": [
    {
      "name": "John Smith",
      "citizenID": "PT123456",
      "nationality": "PT"
    }
  ]
}
```

### 5.8 Example Response (Success)

```json
201 Created
{
  "id": 45,
  "imoNumber": "IMO 9074729",
  "estimatedArrival": "2025-11-10T08:00:00Z",
  "estimatedDeparture": "2025-11-11T20:00:00Z",
  "status": "InProgress",
  "createdBy": 123456,
  "createdAt": "2025-10-14T14:00:00Z",
  "updatedAt": "2025-10-14T14:00:00Z"
}
```

### 5.9 Example Request (Submit)

```json
POST /api/vessel-visits/45/submit
```

### 5.10 Example Response (Submit)

```json
200 OK
{
  "id": 45,
  "imoNumber": "IMO 9074729",
  "estimatedArrival": "2025-11-10T08:00:00Z",
  "estimatedDeparture": "2025-11-11T20:00:00Z",
  "status": "Submitted",
  "createdBy": 123456,
  "createdAt": "2025-10-14T14:00:00Z",
  "updatedAt": "2025-10-14T14:05:30Z"
}
```

### 5.11 Error Handling

- Missing or invalid fields → `400 Bad Request`.
- Invalid ISO 6346 container ID → `422 Unprocessable Entity`.
- Attempt to edit after submission → `403 Forbidden` or `InvalidOperationException`.
- Non-existent vessel or agent → `404 Not Found` (validated in service layer).
- Duplicate manifest type → `400 Bad Request` or `InvalidOperationException`.
- Hazmat without crew info on submission → `400 Bad Request`.
- Invalid state transitions → `400 Bad Request` or `InvalidOperationException`.

**Example Error Response (Missing Crew for Hazmat):**

```json
400 Bad Request
{
  "error": "Crew information is required when handling hazardous cargo."
}
```

### 5.12 Acceptance Tests

| Test | Description | Criteria |
|------|-------------|----------|
| T1 | Create VVN with valid data | Returns VVN DTO with status `InProgress`, HTTP 201 Created |
| T2 | Create with invalid ISO 6346 container ID | Throws `BadRequestHttpException`, HTTP 422 Unprocessable Entity |
| T3 | Create with invalid dates (departure before arrival) | Throws `BadRequestHttpException`, HTTP 400 Bad Request |
| T4 | Submit complete VVN | Returns VVN DTO with status `Submitted`, HTTP 200 OK |
| T5 | Submit incomplete VVN (Hazmat without crew) | Throws `BadRequestHttpException`, HTTP 400 Bad Request |
| T6 | Submit VVN already submitted | Throws `BadRequestHttpException`, HTTP 400 Bad Request |
| T7 | Add duplicate manifest type | Throws `BadRequestHttpException`, HTTP 400 Bad Request |
| T8 | Modify VVN after submission | Throws `BadRequestHttpException`, HTTP 403 Forbidden |
| T9 | Add more than 2 manifests | Throws `BadRequestHttpException`, HTTP 400 Bad Request |
| T10 | Create with non-existent vessel | Throws `NotFoundHttpException`, HTTP 404 Not Found |

---

## 6. Implementation

The implementation follows the design specified in the C4+1 diagrams. Key components:

- **Domain Layer:**
  - `VesselVisitNotification.cs` - Aggregate root with business logic
  - `CargoManifest.cs`, `Container.cs`, `CrewMember.cs` - Entities
  - `ContainerID.cs`, `CitizenID.cs` - Value objects with validation
  - `VVNStatus.cs`, `ManifestType.cs`, `CargoType.cs` - Enumerations
  - `IVesselVisitRepository.cs` - Repository interface

- **Application Layer:**
  - `VesselVisitService.cs` - Application service orchestrating use cases
  - `IVesselVisitService.cs` - Service interface
  - DTOs: `CreateVesselVisitDto.cs`, `VesselVisitDto.cs`, etc.

- **Infrastructure Layer:**
  - `VesselVisitRepository.cs` - EF Core repository implementation
  - `ApplicationDbContext.cs` - DbContext with DbSets
  - `UnitOfWork.cs` - Transaction management

- **WebApi Layer:**
  - `VesselVisitController.cs` - REST API controller

---

## 7. Integration/Demonstration

### Usage Flow

1. **Create VVN:** Agent starts a new notification via POST (status = `InProgress`).
2. **Add Cargo Manifest(s):** Agent adds containers with cargo details (Loading/Unloading).
3. **Add Crew Info:** If Hazmat cargo is present, agent adds crew members.
4. **Save Draft:** VVN can be saved and edited later while status is `InProgress`.
5. **Submit VVN:** Once complete, agent calls submit endpoint → status changes to `Submitted`.
6. **Review:** Port Authority receives and evaluates the VVN (US 2.2.7 - Approve/Reject).

This functionality enables Shipping Agents to digitally announce vessel visits and associated cargo, forming the starting point for all port logistics planning. It ensures that the Port Authority has accurate, validated data for dock assignment and that the entire process is traceable, secure, and aligned with real-world port operations.

---

## 8. Observations

No observations.
