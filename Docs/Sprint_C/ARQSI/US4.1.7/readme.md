# US 4.1.7 — Create Vessel Visit Execution (Sprint C Documentation)

> **Sprint C Architecture Documentation**
> This directory contains the C4+1 architectural views for US 4.1.7, following the same monochrome styling pattern used in Sprint B and Sprint C.

## Overview

A **Logistics Operator** creates a **Vessel Visit Execution (VVE)** record when a vessel arrives at the port, so that the actual start of operations can be logged and monitored.

In the implemented architecture, the **OEM module** (Node.js API) provides a REST API endpoint to create VVEs referencing approved VVNs. The SPA provides a user-friendly dialog that shows available VVNs and allows easy VVE creation.

### Key Scenarios

1. **Load Available VVNs**: Operator opens the create dialog; SPA fetches approved VVNs that don't have an existing VVE.
2. **Select VVN and Create VVE**: Operator selects a VVN, confirms the actual arrival time, and creates the VVE.
3. **Status Assignment**: VVE is automatically marked as "In Progress" upon creation.

### Acceptance Criteria Coverage (as implemented)

* **REST API** allows creating a new VVE referencing an existing VVN via `POST /api/vessel-visit-executions`.
* **Recorded fields**: vessel identifier (IMO), actual arrival time, creator user ID/name.
* **Automatic VVE identifier** assigned using pattern `VVE-XXXX` (like VVN IDs).
* **SPA** eases VVE creation using `CreateVveFromVvnDialog` component showing available VVN information.
* Once created, **VVE is marked as "In Progress"**.

---

## Architecture Documentation (C4+1)

### Level 1 - Context (System Level)

High-level view of the operator creating a VVE through the Port Management System.

**Process View:**

* [Create VVE](level-1/process-view/ssd-create-vve.puml)

---

### Level 2 - Container (Application Level)

Shows the main containers involved: React SPA, OEM Node.js API, Backend C# API, MongoDB.

**Process View:**

* [Create VVE](level-2/process-view/ssd-create-vve.puml)

---

### Level 3 - Component (Module Level)

Shows component-level interactions across the SPA and OEM services.

**Process View:**

* [Create VVE](level-3/process-view/ssd-create-vve.puml)

---

### Level 4 - Code (Implementation & Logical Level)

**Implementation View:**

* [Frontend Implementation](level-4/implementation-view/frontend_implementation_view.puml)

**Logical View:**

* [Backend Logical View](level-4/logical-view/backend_logical_view.puml)

**Process View:**

* [Create VVE](level-4/process-view/sd-create-vve.puml)

**Key Implementation Details (matching code):**

* **Available VVNs**: OEM fetches approved VVNs from Backend, filters out those with existing VVEs.
* **VVE Creation**: Service validates VVN is approved, generates sequential ID, creates with "InProgress" status.
* **ID Pattern**: `CounterModel` atomically increments sequence, formats as `VVE-XXXX`.
* **Cached VVN Data**: VVE stores `estimatedArrival`, `estimatedDeparture`, `assignedDockId` for metrics.

---

## API Endpoint

### POST /api/vessel-visit-executions

Creates a new Vessel Visit Execution.

**Request Body:**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `vvnId` | number | Yes | ID of the approved VVN |
| `vesselIdentifier` | string | No* | Vessel IMO number (*defaults to VVN's imoNumber) |
| `actualArrivalTime` | string (ISO) | No* | Actual arrival time (*defaults to now) |
| `notes` | string | No | Optional notes |

**Response (201 Created):**

```json
{
  "id": "VVE-0001",
  "vvnId": 123,
  "vesselIdentifier": "9578444",
  "actualArrivalTime": "2026-01-04T15:30:00.000Z",
  "status": "InProgress",
  "createdByUserId": "user@example.com",
  "createdByName": "John Doe",
  "createdAt": "2026-01-04T15:30:00.000Z",
  "estimatedArrival": "2026-01-04T14:00:00.000Z",
  "estimatedDeparture": "2026-01-05T10:00:00.000Z",
  "assignedDockId": 5,
  "notes": ""
}
```

**Error Responses:**

| Status | Description |
|--------|-------------|
| 400 | `vvnId` is required |
| 400 | VVN is not approved |
| 404 | VVN not found |
| 409 | VVE already exists for this VVN |

---

### GET /api/vessel-visit-executions/available-vvns

Returns approved VVNs that don't have an existing VVE.

**Response (200 OK):**

```json
[
  {
    "id": 123,
    "imoNumber": "9578444",
    "estimatedArrival": "2026-01-04T14:00:00.000Z",
    "estimatedDeparture": "2026-01-05T10:00:00.000Z",
    "status": "Approved",
    "assignedDockId": 5
  }
]
```

---

## Frontend Components

### VesselVisitExecutionsPage
Main page that manages VVE list and provides action to create new VVE:
- Opens `CreateVveFromVvnDialog` on button click
- Displays VVEs in table format
- Filters by status, vessel, date range

### CreateVveFromVvnDialog
Two-step dialog for VVE creation:
1. **Step 1 (select)**: Lists available VVNs with IMO, ETA, and dock info
2. **Step 2 (confirm)**: Shows selected VVN summary, arrival time picker, optional notes

### useAvailableVvns Hook
Fetches available VVNs from OEM API:
- Caches results with React Query
- Provides refetch capability

### useCreateVve Hook
Handles VVE creation:
- Calls repository to POST new VVE
- Invalidates queries on success
- Shows toast notification

---

## Data Flow

1. **Dialog Open**: Operator clicks "Create VVE" button
2. **Fetch VVNs**: SPA queries OEM `/available-vvns` endpoint
3. **OEM Filters**: OEM fetches approved VVNs from Backend, filters out those with existing VVE
4. **Display Options**: SPA shows available VVNs as selectable cards
5. **User Selection**: Operator selects VVN, sets arrival time
6. **Create Request**: SPA sends POST to OEM with creation data
7. **Validation**: OEM validates VVN exists and is approved via Backend API
8. **ID Generation**: OEM generates unique VVE ID using Counter collection
9. **Persistence**: OEM creates VVE document with "InProgress" status
10. **Response**: VVE returned to SPA, queries invalidated, toast shown

---

## Related User Stories

- **US 4.1.1**: Create Vessel Visit Notification (VVN) - Creates the VVNs that this story references
- **US 4.1.2**: Approve VVN - Approves VVNs making them available for VVE creation
- **US 4.1.8**: Update VVE - Allows updating berthing time, departure, and dock assignment

---

## Technical Notes

- **VVE ID Pattern**: Sequential IDs generated via atomic `$inc` operation on Counter collection
- **User Extraction**: Creator info extracted from JWT token (email, name)
- **Cached VVN Data**: ETA, ETD, and dock cached on VVE for later metrics calculation
- **Duplicate Prevention**: Service checks for existing VVE before creation (409 Conflict)
- **Authorization**: Requests forward auth header to Backend for VVN validation
