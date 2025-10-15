# User Story 2.2.8 – Vessel Visit Notification Creation & Submission

## Overview

- **As a** Shipping Agent Representative  
- **I want** to create and submit a Vessel Visit Notification (VVN)  
- **So that** the vessel berthing and subsequent loading/unloading operations can be scheduled and planned in a timely manner.

## Description

This user story covers the process of **creating, editing, and submitting a Vessel Visit Notification (VVN)** by an authorized **Shipping Agent Representative**.  
A VVN informs the Port Authority of a vessel’s planned arrival, departure, and cargo details so that berthing and logistics operations can be prepared.

Each notification may include one or more **Cargo Manifests** describing containers to be unloaded or loaded.  
The system must validate container identifiers, ensure data consistency, and maintain a clear workflow from draft (“in progress”) to final submission (“submitted”).

## Acceptance Criteria / Comments

- The Cargo Manifest data for unloading and/or loading is included.  
- The system must validate that container identifiers comply with ISO 6346: 2022.  
- Information about the crew (name, citizen ID, nationality) may be required when handling hazardous cargo.  
- Vessel Visit Notifications can remain “in progress” while incomplete and are editable by the agent.  
- When ready for approval, the agent must change the state to “submitted.”  
- All submissions and state changes are timestamped and logged for traceability.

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
| `POST /api/vessel-visits` | Create a new Vessel Visit Notification (status = `in_progress`) |
| `PATCH /api/vessel-visits/{id}` | Update details of an “in progress” VVN |
| `PATCH /api/vessel-visits/{id}/submit` | Mark the VVN as `submitted` for Port Authority review |
| `POST /api/vessel-visits/{id}/cargo-manifests` | Add a new Cargo Manifest (loading or unloading) to a VVN |

---

## Data Model

### Vessel Visit Notification

| Field | Type | Validation & Comments |
|--------|------|------------------------|
| `id` | int | Auto-generated |
| `vesselId` | int (FK) | Required; must reference an existing vessel |
| `eta` | datetime | Required; expected time of arrival |
| `etd` | datetime | Required; must be later than ETA |
| `status` | enum(`in_progress`,`submitted`,`approved`,`rejected`) | Default = `in_progress` |
| `crewInfo` | list\<CrewMember> | Optional; mandatory if cargo type includes HAZMAT |
| `cargoManifests` | list\<CargoManifest> | One or more entries describing cargo |
| `createdBy` | FK (ShippingAgentRepresentative) | Required |
| `createdAt` | datetime | Auto-generated |
| `updatedAt` | datetime | Auto-updated |

### Cargo Manifest

| Field | Type | Validation & Comments |
|--------|------|------------------------|
| `id` | int | Auto-generated |
| `manifestType` | enum(`loading`,`unloading`) | Required; defines cargo direction |
| `containers` | list\<Container> | Required; must contain ≥ 1 container |

### Container

| Field | Type | Validation & Comments |
|--------|------|------------------------|
| `containerId` | string | Must match ISO 6346 pattern `^[A-Z]{3}U\d{6}\d$` |
| `cargoDescription` | string | Required short text of contents |
| `cargoType` | enum(`General`,`Reefer`,`HAZMAT`,`Oversized`,`Electronics`,`Other`) | Required |
| `bay` | int | Required position (longitudinal) |
| `row` | int | Required position (widthwise) |
| `tier` | int | Required position (vertical stack) |

### Crew Member (optional)

| Field | Type | Validation & Comments |
|--------|------|------------------------|
| `name` | string | Required |
| `citizenId` | string | Required |
| `nationality` | string | Required |

---

## Validation Rules

- `vesselId`, `eta`, and `etd` are mandatory; `etd > eta`.  
- Each `containerId` must be unique per manifest and ISO compliant.  
- A VVN may include **one Cargo Manifest (either unloading or loading), two (both unloading and loading), or none (e.g., maintenance calls).**  
- A VVN may only transition from `in_progress` → `submitted`; updates after submission are blocked.  
- If any container has `cargoType = HAZMAT`, `crewInfo` must include a designated safety officer.  
- All changes are audited with timestamp and user ID.

---

## Example Request (Create)

```json
POST /api/vessel-visits
{
  "vesselId": 101,
  "eta": "2025-11-10T08:00:00Z",
  "etd": "2025-11-11T20:00:00Z",
  "status": "in_progress",
  "cargoManifests": [
    {
      "manifestType": "unloading",
      "containers": [
        {
          "containerId": "MSKU3881445",
          "cargoDescription": "Refrigerated fruit",
          "cargoType": "Reefer",
          "bay": 5,
          "row": 8,
          "tier": 3
        },
        {
          "containerId": "CMAU1234567",
          "cargoDescription": "Consumer electronics",
          "cargoType": "Electronics",
          "bay": 6,
          "row": 12,
          "tier": 2
        }
      ]
    }
  ],
  "crewInfo": [
    {"name": "John Smith", "citizenId": "PT123456", "nationality": "PT"}
  ]
}
```
## Example Response (Success)

```json
201 Created
{
  "id": 45,
  "vesselId": 101,
  "eta": "2025-11-10T08:00:00Z",
  "etd": "2025-11-11T20:00:00Z",
  "status": "in_progress",
  "createdBy": 23,
  "createdAt": "2025-10-14T14:00:00Z"
}
```

## Example Request (Submit)
```json
PATCH /api/vessel-visits/45/submit
{
  "status": "submitted"
}
```

## Example Response (Submit)
```json
204 No Content
```

## Architecture Overview

This feature belongs to the **Port Management System backend**, implemented in ASP.NET Core and C#. The architecture follows a layered approach:

- **Web Application (Frontend):** Allows Shipping Agent Representatives to fill and submit VVNs.  
- **API Application (Backend):** Handles business logic and validations in `VesselVisitController`.  
- **Database (SQL Server):** Stores VVN, Cargo Manifest, and Container data linked to agents and vessels.

Refer to C4 diagrams in `C4/` folder:

- **Context Diagram:** Shows interaction between Shipping Agents and Port Authority.  
- **Container Diagram:** Displays Web App, API, and DB relationships.  
- **Component Diagram:** Highlights the `VesselVisitController` and its data services.

---

## Usage Flow

1. **Create VVN:** Agent starts a new notification (status = `in_progress`).  
2. **Add Cargo Manifest(s):** Agent enters containers and cargo details (loading/unloading).  
3. **Save Draft:** VVN can be saved and edited later.  
4. **Submit VVN:** Once complete, agent changes status → `submitted`.  
5. **Review:** Port Authority receives and evaluates the VVN (US 2.2.7).

---

## Testing

- Verify container ID validation (ISO 6346).  
- Ensure status transition rules are enforced.  
- Confirm crew requirements trigger for HAZMAT cargo.  
- Unit tests cover validation and state logic.  
- Integration tests validate API endpoints and authentication flow.

---

## Error Handling

- Missing or invalid fields → `400 Bad Request`.  
- Invalid ISO 6346 container ID → `422 Unprocessable Entity`.  
- Attempt to edit after submission → `403 Forbidden`.  
- Non-existent vessel or agent → `404 Not Found`.

---

## Usage

This functionality enables Shipping Agents to digitally announce vessel visits and associated cargo, forming the starting point for all port logistics planning.  
It ensures that the Port Authority has accurate, validated data for dock assignment and that the entire process is traceable, secure, and aligned with real-world port operations.

