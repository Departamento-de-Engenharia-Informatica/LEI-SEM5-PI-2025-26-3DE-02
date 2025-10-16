# User Story 2.2.8 – Vessel Visit Notification Creation & Submission

## Overview

- **As a** Shipping Agent Representative  
- **I want** to create and submit a Vessel Visit Notification (VVN)  
- **So that** the vessel berthing and subsequent loading/unloading operations can be scheduled and planned in a timely manner.

## Description

This user story covers the process of **creating, editing, and submitting a Vessel Visit Notification (VVN)** by an authorized **Shipping Agent Representative**.  
A VVN informs the Port Authority of a vessel's planned arrival, departure, and cargo details so that berthing and logistics operations can be prepared.

Each notification may include one or more **Cargo Manifests** describing containers to be unloaded or loaded.  
The system must validate container identifiers, ensure data consistency, and maintain a clear workflow from draft ("InProgress") to final submission ("Submitted").

## Acceptance Criteria / Comments

- The Cargo Manifest data for unloading and/or loading is included.  
- The system must validate that container identifiers comply with ISO 6346:2022 (format: 3 uppercase letters + 'U' + 6 digits + 1 check digit, e.g., MSKU3881445).  
- Information about the crew (name, citizen ID, nationality) is **mandatory** when handling hazardous cargo (CargoType = Hazmat).  
- Vessel Visit Notifications remain "InProgress" while incomplete and are editable by the agent.
- Only VVNs with status "InProgress" can be modified (edited, manifests added/removed, crew updated).
- When ready for approval, the agent must call the Submit method to change the state to "Submitted."  
- Once submitted, the VVN cannot be edited or reverted to "InProgress" status.
- A VVN can have at most **2 cargo manifests**: one for Loading and one for Unloading (no duplicates of the same type).
- All submissions and state changes are timestamped (UpdatedAt) and logged for traceability.

## Dependencies / References

- **US 2.2.2 – Vessel Registration:** Vessels must exist before creating a VVN.  
- **US 2.2.5 / 2.2.6 – Shipping Agent and Representative Management:** Defines authorized users.  
- **US 2.2.7 – Review and Approval of VVN:** Triggered after submission.  
- **US 2.2.9 – Edit VVN (in progress)** and **US 2.2.10 – View VVN Status:** Complementary features.

## Analysis

![System Sequence Diagram](svg/system-sequence-diagram-US2.2.8.svg)

The diagram illustrates how a Shipping Agent Representative creates a new VVN, attaches cargo data, and submits it for Port Authority review.

---

## Main API Endpoints

| Method | Endpoint | Description |
|---------|-----------|-------------|
| `GET /api/vessel-visits` | List all VVNs for the logged-in representative (filter by status, vessel, date) |
| `GET /api/vessel-visits/{id}` | Retrieve a specific VVN and its cargo manifests |
| `POST /api/vessel-visits` | Create a new Vessel Visit Notification (status = `InProgress`) |
| `PATCH /api/vessel-visits/{id}` | Update details of an "InProgress" VVN |
| `POST /api/vessel-visits/{id}/submit` | Mark the VVN as `Submitted` for Port Authority review |
| `POST /api/vessel-visits/{id}/cargo-manifests` | Add a new Cargo Manifest (Loading or Unloading) to a VVN |
| `DELETE /api/vessel-visits/{id}/cargo-manifests/{type}` | Remove a Cargo Manifest from an "InProgress" VVN |
| `POST /api/vessel-visits/{id}/crew-members` | Add crew member(s) to a VVN |

---

## Data Model

### Vessel Visit Notification (VesselVisit)

| Field | Type | Validation & Comments |
|--------|------|------------------------|
| `id` | int | Auto-generated |
| `vesselId` | int (FK) | Required; must reference an existing vessel |
| `estimatedArrival` | DateTimeOffset | Required; expected time of arrival with timezone |
| `estimatedDeparture` | DateTimeOffset | Required; must be later than estimatedArrival |
| `status` | enum(`InProgress`,`Submitted`,`Approved`,`Rejected`) | Default = `InProgress` |
| `crewMembers` | IReadOnlyCollection\<CrewMember> | Optional; mandatory if any cargo manifest contains Hazmat cargo |
| `cargoManifests` | IReadOnlyCollection\<CargoManifest> | 0-2 manifests (one Loading and/or one Unloading) |
| `createdBy` | int (FK to ShippingAgentRepresentative) | Required; validated in service layer |
| `createdAt` | DateTime | Auto-generated (UTC) |
| `updatedAt` | DateTime | Auto-updated on every modification (UTC) |

### Cargo Manifest (CargoManifest)

| Field | Type | Validation & Comments |
|--------|------|------------------------|
| `id` | int | Auto-generated |
| `manifestType` | enum(`Loading`,`Unloading`) | Required; defines cargo direction |
| `containers` | IReadOnlyCollection\<Container> | Required; must contain ≥ 1 container; duplicate container IDs not allowed |
| `vesselVisitId` | int (FK) | Auto-set by aggregate |

### Container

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

### Crew Member (CrewMember)

| Field | Type | Validation & Comments |
|--------|------|------------------------|
| `name` | string | Required |
| `citizenID` | CitizenID (Value Object) | Required; alphanumeric, max 20 characters, uppercase |
| `nationality` | string | Required |

---

## Validation Rules

### Domain-Level Validations (enforced by aggregate)

- `vesselId`, `estimatedArrival`, and `estimatedDeparture` are mandatory; `estimatedDeparture > estimatedArrival`.  
- Each `containerID` must be unique per manifest and ISO 6346:2022 compliant.  
- A VVN may include **zero, one, or two Cargo Manifests** (max one Loading + max one Unloading).
- Duplicate manifest types are not allowed (e.g., two Loading manifests).
- Only VVNs with status `InProgress` can be modified (add/remove manifests, update times, add crew).
- Status transitions:
  - `InProgress` → `Submitted` ✓ (via Submit method)
  - `InProgress` → `Approved` ✗ (must submit first)
  - `InProgress` → `Rejected` ✗ (must submit first)
  - `Submitted` → `InProgress` ✗ (cannot revert)
  - `Submitted` → `Approved` ✓ (via Approve method)
  - `Submitted` → `Rejected` ✓ (via Reject method)
  - `Approved` or `Rejected` → any ✗ (terminal states)
- If any container has `cargoType = Hazmat`, crew information must be provided before submission.
- Container positions (bay, row, tier) must all be positive integers (> 0).

### Service-Level Validations

- `vesselId` must reference an existing vessel in the system.
- `createdBy` must reference a valid ShippingAgentRepresentative.
- All changes are audited with timestamp and user ID.

---

## Example Request (Create)

```json
POST /api/vessel-visits
{
  "vesselId": 101,
  "estimatedArrival": "2025-11-10T08:00:00Z",
  "estimatedDeparture": "2025-11-11T20:00:00Z",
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

## Example Response (Success)

```json
201 Created
{
  "id": 45,
  "vesselId": 101,
  "estimatedArrival": "2025-11-10T08:00:00Z",
  "estimatedDeparture": "2025-11-11T20:00:00Z",
  "status": "InProgress",
  "createdBy": 23,
  "createdAt": "2025-10-14T14:00:00Z",
  "updatedAt": "2025-10-14T14:00:00Z"
}
```

## Example Request (Submit)

```json
POST /api/vessel-visits/45/submit
```

## Example Response (Submit)

```json
200 OK
{
  "id": 45,
  "vesselId": 101,
  "estimatedArrival": "2025-11-10T08:00:00Z",
  "estimatedDeparture": "2025-11-11T20:00:00Z",
  "status": "Submitted",
  "createdBy": 23,
  "createdAt": "2025-10-14T14:00:00Z",
  "updatedAt": "2025-10-14T14:05:30Z"
}
```

## Example Error Response (Missing Crew for Hazmat)

```json
400 Bad Request
{
  "error": "Crew information is required when handling hazardous cargo."
}
```

## Architecture Overview

This feature belongs to the **Port Management System backend**, implemented in ASP.NET Core and C#. The architecture follows **Domain-Driven Design (DDD)** principles with a layered approach:

- **Domain Layer:** Contains the `VesselVisit` aggregate root with encapsulated business logic, value objects (`ContainerID`, `CitizenID`), entities (`CargoManifest`, `Container`, `CrewMember`), and enums.
- **Application Layer:** `VesselVisitService` orchestrates use cases and validates cross-aggregate references (vessel, representative).
- **Infrastructure Layer:** `VesselVisitRepository` handles persistence using Entity Framework Core.
- **API Layer:** `VesselVisitController` exposes RESTful endpoints.
- **Web Application (Frontend):** Allows Shipping Agent Representatives to fill and submit VVNs.

### Aggregate Design

`VesselVisit` is the aggregate root that ensures consistency for:
- Cargo manifests and their containers
- Crew member information
- Status transitions and business rules

External references (vesselId, createdBy) are stored as IDs only, maintaining aggregate boundaries.

Refer to C4 diagrams in `C4/` folder:

- **Context Diagram:** Shows interaction between Shipping Agents and Port Authority.  
- **Container Diagram:** Displays Web App, API, and DB relationships.  
- **Component Diagram:** Highlights the `VesselVisitController` and its data services.

---

## Usage Flow

1. **Create VVN:** Agent starts a new notification via POST (status = `InProgress`).  
2. **Add Cargo Manifest(s):** Agent adds containers with cargo details (Loading/Unloading).  
3. **Add Crew Info:** If Hazmat cargo is present, agent adds crew members.
4. **Save Draft:** VVN can be saved and edited later while status is `InProgress`.  
5. **Submit VVN:** Once complete, agent calls submit endpoint → status changes to `Submitted`.  
6. **Review:** Port Authority receives and evaluates the VVN (US 2.2.7 - Approve/Reject).

---

## Business Rules Summary

1. **Modification Restriction:** Only `InProgress` VVNs can be modified.
2. **Manifest Limit:** Maximum 2 manifests per VVN (one Loading + one Unloading).
3. **Hazmat Requirement:** Crew info mandatory for submission if any container is Hazmat.
4. **ISO 6346 Compliance:** All container IDs must follow the standard format.
5. **Unique Container IDs:** Within each manifest, container IDs must be unique.
6. **Time Validation:** Estimated departure must be after estimated arrival.
7. **State Transitions:** Enforced via explicit methods (Submit, Approve, Reject).
8. **Audit Trail:** All changes tracked via `updatedAt` timestamp.

---

## Testing

- Verify container ID validation (ISO 6346:2022 compliance).  
- Ensure status transition rules are enforced (cannot skip submission, cannot revert after approval).  
- Confirm crew requirements trigger validation for Hazmat cargo before submission.
- Test duplicate manifest type prevention.
- Validate that modifications are blocked after submission.
- Unit tests cover validation and state logic in the domain layer.  
- Integration tests validate API endpoints, authentication flow, and cross-aggregate validations.

---

## Error Handling

- Missing or invalid fields → `400 Bad Request`.  
- Invalid ISO 6346 container ID → `422 Unprocessable Entity`.  
- Attempt to edit after submission → `403 Forbidden` or `InvalidOperationException`.  
- Non-existent vessel or agent → `404 Not Found` (validated in service layer).
- Duplicate manifest type → `400 Bad Request` or `InvalidOperationException`.
- Hazmat without crew info on submission → `400 Bad Request`.
- Invalid state transitions → `400 Bad Request` or `InvalidOperationException`.

---

## Usage

This functionality enables Shipping Agents to digitally announce vessel visits and associated cargo, forming the starting point for all port logistics planning.  
It ensures that the Port Authority has accurate, validated data for dock assignment and that the entire process is traceable, secure, and aligned with real-world port operations.

The implementation follows DDD principles with the `VesselVisit` aggregate root maintaining invariants and ensuring consistency within its boundaries, while the service layer validates cross-aggregate references.
