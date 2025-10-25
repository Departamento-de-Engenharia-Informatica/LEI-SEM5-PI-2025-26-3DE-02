# US 2.2.10 — View Vessel Visit Notification Status

## 1. Context

A Shipping Agent Representative needs to monitor the status of Vessel Visit Notifications (VVNs) submitted to the Port Authority. This visibility is crucial for operational planning, as representatives need to know whether their notifications are still being prepared (InProgress), awaiting review (Submitted), have been approved with dock assignments (Approved), or have been rejected with reasons (Rejected).

This user story covers the process of **viewing and searching Vessel Visit Notifications** by an authorized **Shipping Agent Representative**. The representative can view their own notifications and also notifications submitted by other representatives from the same shipping agent organization. This organizational visibility supports collaboration and ensures seamless coverage when representatives are unavailable.

The system provides comprehensive search and filtering capabilities by vessel (IMO number), status, representative, and time range, enabling representatives to quickly find specific notifications and track their progress through the approval workflow.

### 1.1 List of Issues

**Analysis:**

- Identify query requirements for viewing VVNs with various filters.
- Define authorization rules: own notifications vs. organization-wide visibility.
- Establish data model for status tracking and decision history.
- Define domain model following DDD principles.
- Ensure performance with proper indexing and eager loading.

**Design:**

- Define service and repository API for query operations with multiple filter criteria.
- Model the flows and components in C4+1 diagrams (4 levels with multiple views).
- Design query patterns supporting single and combined filters.
- Ensure efficient database queries with proper includes.

**Implementation:**

- Implement `VesselVisitService` query methods with filtering capabilities.
- Implement `VesselVisitRepository` with specialized query methods.
- Support filtering by: IMO number, status, representative, organization, and time range.
- Expose REST API endpoints via `VesselVisitController` with flexible query parameters.
- Implement eager loading of related entities (cargo manifests, containers).

**Test:**

- Validate query operations with various filter combinations.
- Test authorization: representative can view own and organization's notifications.
- Test search by IMO number returns correct vessels.
- Test filter by status returns only matching notifications.
- Test filter by representative returns correct subset.
- Test filter by time range includes notifications created or updated in period.
- Test organization-wide query returns all notifications from same organization.

---

## 2. Client Clarifications

- Representatives can view their own submitted VVNs and VVNs from other representatives in the same organization.
- Search and filtering support multiple criteria: vessel (IMO), status, representative, and time.
- All statuses are visible: InProgress, Submitted, Approved (with dock assignment), Rejected (with reason).
- Time filtering includes both creation time and last update time for better tracking.
- Query results include full VVN details including cargo manifests and decision history.
- Representatives cannot view notifications from other organizations.

---

## 3. Requirements

**As a** Shipping Agent Representative  
**I want** to view the status of all my submitted Vessel Visit Notifications  
**So that** I am always informed about the decisions of the Port Authority.

### Acceptance Criteria

- The Shipping Agent Representative can view all their own submitted Vessel Visit Notifications.
- The representative may also view the status of VVNs submitted by other representatives working for the same shipping agent organization.
- Vessel Visit Notifications must be searchable and filterable by:
  - **Vessel (IMO number):** View all notifications for a specific vessel
  - **Status:** Filter by InProgress, Submitted, Approved, or Rejected
  - **Representative:** View notifications created by a specific representative
  - **Time:** Filter by creation or update time range (from/to dates)
- Approved notifications must display the assigned dock information.
- Rejected notifications must display the rejection reason provided by the Port Authority Officer.
- Query results must include complete VVN details including cargo manifests, containers, and crew members.
- The system must prevent representatives from viewing notifications from other organizations.

### Dependencies / References

- **US 2.2.8 – Create/Submit Vessel Visit Notifications:** VVNs must be created before they can be viewed.
- **US 2.2.7 – Review and Approval of VVN:** Port Authority Officers approve/reject notifications, changing their status.
- **US 2.2.5 / 2.2.6 – Shipping Agent and Representative Management:** Defines representatives and their organizational relationships.
- **US 2.2.2 – Vessel Registration:** IMO numbers reference existing vessels.

---

## 4. Analysis

### 4.1 Domain Model

**Entities:**

- `VesselVisit` (Aggregate Root) - Contains VVN data with status tracking.
- `VesselVisitDecision` - Records approval/rejection decisions by Port Authority Officers.
- `CargoManifest` - Cargo information included in query results.
- `Container` - Container details within manifests.
- `CrewMember` - Crew information.

**Value Objects:**

- `VesselVisitId` - Strongly-typed identifier for vessel visits.
- `VesselVisitStatus` - Enumeration (InProgress, Submitted, Approved, Rejected).
- `CitizenId` - Reference to representatives.

**Services:**

- `VesselVisitService` (Application Layer) - Orchestrates query operations with filtering.
- `IVesselVisitService` - Service interface.

**Repositories:**

- `IVesselVisitRepository` (Domain Layer) - Persistence contract with specialized query methods.
- `VesselVisitRepository` (Infrastructure Layer) - EF Core implementation with filtering and eager loading.

**DTOs:**

- `VesselVisitDto` - Output representation of vessel visits with all related data.
- `CargoManifestDto` - Embedded cargo manifest details.
- `ContainerDto` - Container details.
- `CrewMemberDto` - Crew member information.
- `VesselVisitDecisionDto` - Decision log entry.

**Persistence:**

- `ApplicationDbContext` - EF Core DbContext with DbSets for VesselVisits.
- `UnitOfWork` - Manages database transactions (not used for read operations).

### 4.2 Business Rules

**Domain-Level Rules:**

1. VVN status transitions follow a strict workflow: InProgress → Submitted → Approved/Rejected.
2. Only VVNs in "InProgress" status can be modified by representatives.
3. Approved VVNs must have an assigned dock ID.
4. Rejected VVNs must have a rejection reason (minimum 10 characters).
5. Decision log tracks all status changes with timestamp and officer ID.

**Service-Level Authorization:**

- Representatives can query their own VVNs (where `CreatedBy == representativeId`).
- Representatives can query VVNs from their organization:
  1. Find representative's organization ID
  2. Find all representatives in that organization
  3. Return VVNs created by any representative in that organization
- Representatives cannot access VVNs from other organizations.

**Query Rules:**

- **By IMO Number:** Returns all VVNs for the specified vessel (multiple visits possible).
- **By Status:** Returns all VVNs with matching status.
- **By Representative:** Returns VVNs created by specific representative, ordered by creation date (most recent first).
- **By Time Range:** Returns VVNs where `CreatedAt` or `UpdatedAt` falls within the specified period.
- **By Organization:** Returns all VVNs from representatives in the same organization as the querying representative.
- **No Filter:** Returns all VVNs (typically restricted by authorization).

**Performance Considerations:**

- Eager loading with `.Include()` for CargoManifests and Containers to avoid N+1 queries.
- Repository uses `ApplyIncludes()` consistently across all query methods.
- Time-based queries use indexed DateTime fields for efficiency.

---

## 5. Design

### 5.1 Realization

The implementation follows a layered DDD architecture:

**VesselVisitController** (WebApi)  
↓ calls  
**VesselVisitService** (Application)  
↓ uses  
**VesselVisitRepository** (Infrastructure)  
**RepresentativeRepository** (Infrastructure) - for organization lookup  
↓ queries  
**VesselVisit Aggregate** (Domain)  
↓ stored in  
**ApplicationDbContext** (Infrastructure)

### 5.2 Architecture Overview

This feature belongs to the **Port Management System backend**, implemented in ASP.NET Core and C#. The architecture follows **Domain-Driven Design (DDD)** principles with a layered approach:

- **Domain Layer:** Contains the `VesselVisit` aggregate root with status tracking, decision log, and business logic.
- **Application Layer:** `VesselVisitService` orchestrates query operations, applies filters, and maps domain models to DTOs.
- **Infrastructure Layer:** `VesselVisitRepository` handles efficient database queries with proper eager loading and filtering.
- **API Layer:** `VesselVisitController` exposes RESTful query endpoints with flexible query parameters.

### 5.3 C4+1 Model Documentation

The system architecture is documented using the **C4+1 model** across 4 levels of abstraction, each with multiple views:

#### **Level 1 - Context (System Level)**

High-level view showing the system as a black box and its interactions with external actors.

- **Logical View:** `Docs/Sprint_A/US2.2.10/level-1/logical-view/svg/components.svg`  
  Shows the Port Management System and its relationship with Shipping Agent Representatives.

- **Scenario View:** `Docs/Sprint_A/US2.2.10/level-1/scenario-view/svg/use-case.svg`  
  Shows use cases: View Own VVNs, View Organization VVNs, Search/Filter VVNs.

- **Process View:**
  - Search: `Docs/Sprint_A/US2.2.10/level-1/process-view/svg/ssd-search.svg`

#### **Level 2 - Container (Application Level)**

Shows the main containers (applications) and their technologies.

- **Logical View:** `Docs/Sprint_A/US2.2.10/level-2/logical-view/svg/components.svg`  
  Shows Web Application, API Application, and Database containers.

- **Implementation View:** `Docs/Sprint_A/US2.2.10/level-2/implementation-view/svg/packages.svg`  
  Shows package structure: Domain, Application, Infrastructure, WebApi.

- **Scenario View:** `Docs/Sprint_A/US2.2.10/level-2/scenario-view/svg/use-case.svg`  
  Shows use cases organized by container.

- **Process View:**
  - Search: `Docs/Sprint_A/US2.2.10/level-2/process-view/svg/ssd-search.svg`
  - Search Organization: `Docs/Sprint_A/US2.2.10/level-2/process-view/svg/ssd-searchOrganization.svg`

#### **Level 3 - Component (Module Level)**

Shows the main components within each container.

- **Logical View:** `Docs/Sprint_A/US2.2.10/level-3/logical-view/svg/components.svg`  
  Shows VesselVisitController, VesselVisitService, VesselVisitRepository, RepresentativeRepository, and Domain components.

- **Implementation View:** `Docs/Sprint_A/US2.2.10/level-3/implementation-view/svg/packages.svg`  
  Shows packages with main classes: VesselVisit, VesselVisitStatus, VesselVisitDecision.

- **Physical View:** `Docs/Sprint_A/US2.2.10/level-3/physical-view/svg/deployment.svg`  
  Shows deployment on Web Server, Application Server, and Database Server.

- **Process View:**
  - Search: `Docs/Sprint_A/US2.2.10/level-3/process-view/svg/ssd-search.svg`
  - Search Organization: `Docs/Sprint_A/US2.2.10/level-3/process-view/svg/ssd-searchOrganization.svg`

#### **Level 4 - Code (Class Level)**

Shows detailed class structure with attributes, methods, and relationships.

- **Logical View:** `Docs/Sprint_A/US2.2.10/level-4/logical-view/svg/components.svg`  
  Shows detailed component diagram with query responsibilities.

- **Implementation View:** `Docs/Sprint_A/US2.2.10/level-4/implementation-view/svg/classes.svg`  
  Shows complete class diagram with all query methods:

  - `VesselVisit` aggregate root with status and decision log
  - `VesselVisitStatus` enumeration
  - `VesselVisitService` with query methods (GetAll, GetByImoNumber, GetByStatus, GetByRepresentative, GetByRepresentativeOrganization, GetByTime)
  - `VesselVisitRepository` with specialized query implementations
  - `VesselVisitController` REST query endpoints

- **Physical View:** `Docs/Sprint_A/US2.2.10/level-4/physical-view/svg/deployment.svg`  
  Shows detailed infrastructure with DLLs and database tables with indexes.

- **Process View:**
  - Search: `Docs/Sprint_A/US2.2.10/level-4/process-view/svg/ssd-search.svg`
  - Search Organization: `Docs/Sprint_A/US2.2.10/level-4/process-view/svg/ssd-searchOrganization.svg`

### 5.4 Applied Patterns

- **DDD Aggregate Pattern:** `VesselVisit` maintains consistency of related entities.
- **Repository Pattern:** Abstracts data access with specialized query methods.
- **Query Object Pattern:** Multiple specialized query methods for different filter criteria.
- **DTO Pattern:** Separates API contracts from domain models.
- **Service Layer Pattern:** Orchestrates queries and authorization logic.
- **Dependency Injection:** Loose coupling between layers.
- **Eager Loading:** Repository uses `.Include()` to avoid N+1 query problems.
- **Enumeration Pattern:** `VesselVisitStatus` provides type-safe status values.

### 5.5 Data Model

#### Vessel Visit (VesselVisit)

| Field                | Type                                     | Validation & Comments                                  |
| -------------------- | ---------------------------------------- | ------------------------------------------------------ |
| `Id`                 | VesselVisitId (int)                      | Auto-generated; strongly-typed identifier              |
| `ImoNumber`          | string                                   | Required; references vessel record                     |
| `EstimatedArrival`   | DateTimeOffset                           | Required; expected arrival time with timezone          |
| `EstimatedDeparture` | DateTimeOffset                           | Required; must be after EstimatedArrival               |
| `Status`             | VesselVisitStatus                        | Enumeration: InProgress, Submitted, Approved, Rejected |
| `AssignedDockId`     | int?                                     | Optional; set when approved; references dock           |
| `RejectionReason`    | string?                                  | Optional; set when rejected; minimum 10 characters     |
| `CreatedBy`          | int                                      | Required; representative who created the VVN           |
| `CreatedAt`          | DateTime                                 | Auto-generated (UTC); used for time filtering          |
| `UpdatedAt`          | DateTime                                 | Auto-updated (UTC); used for time filtering            |
| `CargoManifests`     | IReadOnlyCollection<CargoManifest>       | 0-2 manifests (Loading/Unloading)                      |
| `CrewMembers`        | IReadOnlyCollection<CrewMember>          | Optional; required for Hazmat cargo                    |
| `DecisionLog`        | IReadOnlyCollection<VesselVisitDecision> | Audit trail of status changes                          |

#### Vessel Visit Status (Enumeration)

| Value        | Description                                                                |
| ------------ | -------------------------------------------------------------------------- |
| `InProgress` | VVN is being prepared by representative; can be edited                     |
| `Submitted`  | VVN has been submitted and awaits Port Authority review                    |
| `Approved`   | VVN has been approved by Port Authority Officer; includes dock assignment  |
| `Rejected`   | VVN has been rejected by Port Authority Officer; includes rejection reason |

#### Vessel Visit Decision (VesselVisitDecision)

| Field            | Type     | Comments                           |
| ---------------- | -------- | ---------------------------------- |
| `DecisionBy`     | int      | Port Authority Officer ID          |
| `DecisionType`   | string   | "Approved" or "Rejected"           |
| `DecisionReason` | string?  | Rejection reason or approval notes |
| `DecisionDate`   | DateTime | When decision was made (UTC)       |
| `AssignedDockId` | int?     | Dock ID if approved                |

### 5.6 API Endpoints

| Method | Endpoint                                                | Description                                                       |
| ------ | ------------------------------------------------------- | ----------------------------------------------------------------- |
| `GET`  | `/api/vessel-visits`                                    | List all VVNs (no filter)                                         |
| `GET`  | `/api/vessel-visits?imoNumber={imo}`                    | Filter VVNs by vessel IMO number                                  |
| `GET`  | `/api/vessel-visits?status={status}`                    | Filter VVNs by status (InProgress, Submitted, Approved, Rejected) |
| `GET`  | `/api/vessel-visits?representativeId={id}`              | Filter VVNs by representative (creator)                           |
| `GET`  | `/api/vessel-visits?from={date}&to={date}`              | Filter VVNs by creation/update time range                         |
| `GET`  | `/api/vessel-visits/{representativeId}/by-organization` | Get all VVNs from representative's organization                   |
| `GET`  | `/api/vessel-visits/{id}`                               | Get specific VVN by ID                                            |

### 5.7 Example Request (Get All - No Filter)

```http
GET /api/vessel-visits
```

### 5.8 Example Response (Get All)

```
200 OK
[
  {
    "id": 1,
    "imoNumber": "IMO 1234567",
    "estimatedArrival": "2025-11-10T08:00:00Z",
    "estimatedDeparture": "2025-11-11T20:00:00Z",
    "status": "Approved",
    "assignedDockId": 5,
    "rejectionReason": null,
    "createdBy": 101,
    "createdAt": "2025-10-15T10:00:00Z",
    "updatedAt": "2025-10-20T14:30:00Z",
    "cargoManifests": [
      {
        "manifestType": "Unloading",
        "containers": [
          {
            "containerID": "MSKU3881445",
            "cargoDescription": "Electronics",
            "cargoType": "General",
            "bay": 5,
            "row": 8,
            "tier": 3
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
  },
  {
    "id": 2,
    "imoNumber": "IMO 9876543",
    "estimatedArrival": "2025-11-15T10:00:00Z",
    "estimatedDeparture": "2025-11-16T18:00:00Z",
    "status": "Rejected",
    "assignedDockId": null,
    "rejectionReason": "Insufficient dock capacity during requested time period.",
    "createdBy": 102,
    "createdAt": "2025-10-18T09:00:00Z",
    "updatedAt": "2025-10-19T16:00:00Z",
    "cargoManifests": [],
    "crewMembers": []
  },
  {
    "id": 3,
    "imoNumber": "IMO 1234567",
    "estimatedArrival": "2025-12-01T07:00:00Z",
    "estimatedDeparture": "2025-12-02T19:00:00Z",
    "status": "InProgress",
    "assignedDockId": null,
    "rejectionReason": null,
    "createdBy": 101,
    "createdAt": "2025-10-22T11:00:00Z",
    "updatedAt": "2025-10-22T11:00:00Z",
    "cargoManifests": [],
    "crewMembers": []
  }
]
```

### 5.9 Example Request (Filter by IMO Number)

```http
GET /api/vessel-visits?imoNumber=IMO 1234567
```

### 5.10 Example Response (Filter by IMO)

```
200 OK
[
  {
    "id": 1,
    "imoNumber": "IMO 1234567",
    "estimatedArrival": "2025-11-10T08:00:00Z",
    "estimatedDeparture": "2025-11-11T20:00:00Z",
    "status": "Approved",
    "assignedDockId": 5,
    "rejectionReason": null,
    "createdBy": 101,
    "createdAt": "2025-10-15T10:00:00Z",
    "updatedAt": "2025-10-20T14:30:00Z",
    "cargoManifests": [...],
    "crewMembers": [...]
  },
  {
    "id": 3,
    "imoNumber": "IMO 1234567",
    "estimatedArrival": "2025-12-01T07:00:00Z",
    "estimatedDeparture": "2025-12-02T19:00:00Z",
    "status": "InProgress",
    "assignedDockId": null,
    "rejectionReason": null,
    "createdBy": 101,
    "createdAt": "2025-10-22T11:00:00Z",
    "updatedAt": "2025-10-22T11:00:00Z",
    "cargoManifests": [],
    "crewMembers": []
  }
]
```

### 5.11 Example Request (Filter by Status)

```http
GET /api/vessel-visits?status=Approved
```

### 5.12 Example Response (Filter by Status)

```
200 OK
[
  {
    "id": 1,
    "imoNumber": "IMO 1234567",
    "estimatedArrival": "2025-11-10T08:00:00Z",
    "estimatedDeparture": "2025-11-11T20:00:00Z",
    "status": "Approved",
    "assignedDockId": 5,
    "rejectionReason": null,
    "createdBy": 101,
    "createdAt": "2025-10-15T10:00:00Z",
    "updatedAt": "2025-10-20T14:30:00Z",
    "cargoManifests": [...],
    "crewMembers": [...]
  }
]
```

### 5.13 Example Request (Filter by Representative)

```http
GET /api/vessel-visits?representativeId=101
```

### 5.14 Example Response (Filter by Representative)

Returns all VVNs created by representative 101, ordered by creation date (most recent first).

```
200 OK
[
  {
    "id": 3,
    "imoNumber": "IMO 1234567",
    "estimatedArrival": "2025-12-01T07:00:00Z",
    "estimatedDeparture": "2025-12-02T19:00:00Z",
    "status": "InProgress",
    "createdBy": 101,
    "createdAt": "2025-10-22T11:00:00Z",
    "updatedAt": "2025-10-22T11:00:00Z",
    ...
  },
  {
    "id": 1,
    "imoNumber": "IMO 1234567",
    "estimatedArrival": "2025-11-10T08:00:00Z",
    "estimatedDeparture": "2025-11-11T20:00:00Z",
    "status": "Approved",
    "createdBy": 101,
    "createdAt": "2025-10-15T10:00:00Z",
    "updatedAt": "2025-10-20T14:30:00Z",
    ...
  }
]
```

### 5.15 Example Request (Filter by Time Range)

```http
GET /api/vessel-visits?from=2025-10-18T00:00:00Z&to=2025-10-23T23:59:59Z
```

### 5.16 Example Response (Filter by Time)

Returns VVNs where `CreatedAt` or `UpdatedAt` falls within the specified range.

```
200 OK
[
  {
    "id": 2,
    "imoNumber": "IMO 9876543",
    "estimatedArrival": "2025-11-15T10:00:00Z",
    "estimatedDeparture": "2025-11-16T18:00:00Z",
    "status": "Rejected",
    "createdBy": 102,
    "createdAt": "2025-10-18T09:00:00Z",
    "updatedAt": "2025-10-19T16:00:00Z",
    ...
  },
  {
    "id": 3,
    "imoNumber": "IMO 1234567",
    "estimatedArrival": "2025-12-01T07:00:00Z",
    "estimatedDeparture": "2025-12-02T19:00:00Z",
    "status": "InProgress",
    "createdBy": 101,
    "createdAt": "2025-10-22T11:00:00Z",
    "updatedAt": "2025-10-22T11:00:00Z",
    ...
  }
]
```

### 5.17 Example Request (Get by Organization)

```http
GET /api/vessel-visits/101/by-organization
```

### 5.18 Example Response (Get by Organization)

Returns all VVNs created by representatives from the same organization as representative 101.

```
200 OK
[
  {
    "id": 1,
    "imoNumber": "IMO 1234567",
    "status": "Approved",
    "createdBy": 101,
    ...
  },
  {
    "id": 3,
    "imoNumber": "IMO 1234567",
    "status": "InProgress",
    "createdBy": 101,
    ...
  },
  {
    "id": 4,
    "imoNumber": "IMO 5555555",
    "status": "Submitted",
    "createdBy": 103,
    ...
  }
]
```

**Note:** Representative 103 works for the same organization as representative 101.

### 5.21 Error Handling

- Non-existent VVN (for GetById) → `404 Not Found` with message: "Vessel visit with ID {id} not found."
- Invalid status value → `400 Bad Request` with message about valid status values.
- Invalid date format → `400 Bad Request` with message about expected date format.
- Time range with `from` > `to` → `400 Bad Request` with message: "From date must be before To date."
- Representative not found (for organization query) → `404 Not Found` with message: "Representative not found."
- Unauthorized access (different organization) → `403 Forbidden` (if authorization is enforced at API level).

**Example Error Response (Invalid Status):**

```
400 Bad Request
{
  "error": "Invalid status value. Valid values are: InProgress, Submitted, Approved, Rejected."
}
```

**Example Error Response (VVN Not Found):**

```
404 Not Found
{
  "error": "Vessel visit with ID 999 not found."
}
```

### 5.22 Acceptance Tests

| Test | Description                                     | Criteria                                                                       |
| ---- | ----------------------------------------------- | ------------------------------------------------------------------------------ |
| T1   | Get all VVNs (no filter)                        | Returns List<VesselVisitDto>, HTTP 200 OK                                      |
| T2   | Get VVN by valid ID                             | Returns VesselVisitDto with full details, HTTP 200 OK                          |
| T3   | Get VVN by non-existent ID                      | Throws `NotFoundHttpException`, HTTP 404 Not Found                             |
| T4   | Filter by IMO number                            | Returns all VVNs for specified vessel, HTTP 200 OK                             |
| T5   | Filter by IMO number (no matches)               | Returns empty list, HTTP 200 OK                                                |
| T6   | Filter by status InProgress                     | Returns only InProgress VVNs, HTTP 200 OK                                      |
| T7   | Filter by status Submitted                      | Returns only Submitted VVNs, HTTP 200 OK                                       |
| T8   | Filter by status Approved                       | Returns only Approved VVNs with dock assignments, HTTP 200 OK                  |
| T9   | Filter by status Rejected                       | Returns only Rejected VVNs with rejection reasons, HTTP 200 OK                 |
| T10  | Filter by representative                        | Returns VVNs created by specified representative, ordered by date, HTTP 200 OK |
| T11  | Filter by representative (no matches)           | Returns empty list, HTTP 200 OK                                                |
| T12  | Filter by time range                            | Returns VVNs created or updated within range, HTTP 200 OK                      |
| T13  | Filter by time range (no matches)               | Returns empty list, HTTP 200 OK                                                |
| T14  | Get by organization (same org)                  | Returns all VVNs from organization's representatives, HTTP 200 OK              |
| T15  | Get by organization (single representative org) | Returns only that representative's VVNs, HTTP 200 OK                           |
| T16  | Filter with invalid status value                | Returns `400 Bad Request` with error message                                   |
| T17  | Filter with invalid date format                 | Returns `400 Bad Request` with error message                                   |
| T18  | Query includes cargo manifests                  | VVNs include nested cargo manifest data                                        |
| T19  | Query includes containers                       | Cargo manifests include nested container data                                  |
| T20  | Query includes crew members                     | VVNs include crew member data when present                                     |

---

## 6. Implementation

The implementation follows the design specified in the C4+1 diagrams. Key components:

- **Domain Layer:**

  - `VesselVisit.cs` - Aggregate root with status tracking and decision log
  - `VesselVisitId.cs` - Strongly-typed identifier
  - `VesselVisitStatus.cs` - Enumeration (InProgress, Submitted, Approved, Rejected)
  - `VesselVisitDecision.cs` - Decision log entry entity
  - `CargoManifest.cs`, `Container.cs`, `CrewMember.cs` - Related entities
  - `IVesselVisitRepository.cs` - Repository interface with query methods

- **Application Layer:**

  - `VesselVisitService.cs` - Application service with query orchestration
  - `IVesselVisitService.cs` - Service interface
  - DTOs: `VesselVisitDto.cs`, `CargoManifestDto.cs`, `ContainerDto.cs`, `CrewMemberDto.cs`, `VesselVisitDecisionDto.cs`

- **Infrastructure Layer:**

  - `VesselVisitRepository.cs` - EF Core repository with specialized query methods and eager loading
  - `ApplicationDbContext.cs` - DbContext with DbSets for VesselVisits
  - `RepresentativeRepository.cs` - Used for organization lookup

- **WebApi Layer:**
  - `VesselVisitController.cs` - REST API controller with flexible query parameters

### 6.1 Key Implementation Details

**VesselVisit Aggregate:**

- Maintains immutable collections for cargo manifests, crew members, and decision log.
- Status field tracks current state (InProgress, Submitted, Approved, Rejected).
- `AssignedDockId` is set only when status changes to Approved.
- `RejectionReason` is set only when status changes to Rejected.
- `DecisionLog` maintains audit trail of all status changes.
- `CreatedBy` field links VVN to creating representative.
- `CreatedAt` and `UpdatedAt` timestamps support time-based filtering.

**VesselVisitRepository:**

- Overrides `ApplyIncludes()` to eagerly load CargoManifests and Containers.
- Implements specialized query methods:
  - `GetByImoNumberAsync`: Filters by vessel IMO number
  - `GetByStatusAsync`: Filters by VVN status
  - `GetByRepresentativeAsync`: Filters by creator, orders by creation date descending
  - `GetByTimeAsync`: Filters by CreatedAt or UpdatedAt within range
  - `GetByRepresentativeOrganizationAsync`:
    1. Looks up representative's organization
    2. Finds all representatives in that organization
    3. Returns VVNs created by any of those representatives
- Uses LINQ with EF Core for efficient database queries.
- Applies includes consistently across all query methods.

**VesselVisitService:**

- Provides query methods matching repository capabilities.
- Maps domain entities to DTOs with full nested data.
- Handles NotFoundHttpException when VVN doesn't exist.
- Supports multiple query criteria through separate methods.
- Includes decision log in standard VVN DTO or separately via dedicated endpoint.

**VesselVisitController:**

- Exposes flexible query endpoint with optional query parameters.
- Route: `GET /api/vessel-visits?imoNumber=...&status=...&representativeId=...&from=...&to=...`
- Checks query parameters in order and calls appropriate service method.
- Separate endpoint for organization-wide query: `GET /api/vessel-visits/{representativeId}/by-organization`
- Returns 200 OK with results (empty list if no matches).

**Performance Optimization:**

- Eager loading prevents N+1 query problems.
- DateTime fields are indexed for time-range queries.
- Representative and organization lookups use indexed foreign keys.
- Query results are not paginated initially (can be added if needed).

---

## 7. Integration/Demonstration

### Usage Flow

1. **View Own VVNs:** Representative queries their notifications using `?representativeId={id}` to see personal submission history.
2. **View Organization VVNs:** Representative uses `/by-organization` endpoint to see all notifications from colleagues in the same shipping agent organization.
3. **Filter by Vessel:** Representative searches for specific vessel using `?imoNumber={imo}` to track all visits for that vessel.
4. **Filter by Status:** Representative filters by status (e.g., `?status=Approved`) to see which notifications have been approved and their dock assignments.
5. **Check Rejections:** Representative filters by status `Rejected` to review rejection reasons and adjust future submissions.
6. **Time-Based Query:** Representative uses `?from={date}&to={date}` to find notifications from a specific time period.

### Testing

- Functionality can be tested via API endpoints using tools like **Postman**, **Swagger/Scalar**, or **curl**.
- Unit tests cover:
  - Service query methods with various filter combinations
  - Repository query implementations
  - DTO mapping with nested entities
  - Authorization logic (own vs. organization VVNs)
- Integration tests verify:
  - End-to-end query workflows
  - Database query efficiency (N+1 prevention)
  - Filter combinations return correct results
  - Organization-wide queries include correct representatives

This functionality ensures that Shipping Agent Representatives have complete visibility into their vessel visit notifications, supporting effective communication with the Port Authority and enabling proactive operational planning.

---

## 8. Observations

- Query performance can be optimized with database indexing on `CreatedBy`, `Status`, `ImoNumber`, `CreatedAt`, and `UpdatedAt` fields.
- Future enhancements may include pagination for large result sets, especially for organization-wide queries.
- Real-time notifications could be added to alert representatives when VVN status changes.
- Authorization middleware could be added at the API level to enforce organization boundaries.
- The decision log provides full audit trail for compliance and dispute resolution.
- Time-based filtering includes both creation and update times to capture initial submission and subsequent decisions.
