# US 4.1.8 — Update VVE with Actual Berth Time and Dock (Sprint C Documentation)

> **Sprint C Architecture Documentation**
> This directory contains the C4+1 architectural views for US 4.1.8, following the same monochrome styling pattern used in Sprint B (US2.2.11) and Sprint C (US4.1.2, US4.1.3).

## Overview

A **Logistics Operator** updates an **in-progress Vessel Visit Execution (VVE)** with the **actual berth time** and **dock used**, ensuring that discrepancies from the planned dock assignment are automatically recorded.

In the implemented architecture, the **OEM module** (Node.js API) provides a REST API endpoint that supports updating VVE records with actual operational data. The system automatically detects dock discrepancies and generates warning notes for auditability.

### Key Scenarios

1. **Update Berthing Time**: Operator records when the vessel actually berthed at the dock.
2. **Update Actual Dock Used**: Operator records which dock was actually used (may differ from planned).
3. **Automatic Discrepancy Detection**: System compares actual dock vs. planned dock and generates warning if different.
4. **Audit Trail**: All updates are timestamped and logged with user information.

### Acceptance Criteria Coverage (as implemented)

* **REST API supports update** of `berthingTime` and `actualUsedDockId` fields via `PUT /api/vessel-visit-executions/:id`.
* **Automatic warning/note** is generated when `actualUsedDockId` differs from `assignedDockId` (planned dock from VVN).
  * Warning stored in `dockDiscrepancyNote` field with timestamp and user info.
  * Logged to console for operational monitoring.
* **All updates are timestamped and logged** in the `updateLog` array for full auditability:
  * Each log entry includes: `timestamp`, `userId`, `userName`, `field`, `oldValue`, `newValue`, `note`.

---

## Architecture Documentation (C4+1)

### Level 1 - Context (System Level)

High-level view of the operator updating VVE execution data.

**Process View:**

* [Update VVE Berth Time & Dock](level-1/process-view/ssd-update-vve.puml)

---

### Level 2 - Container (Application Level)

Shows the main containers involved: React SPA, OEM Node.js API (MongoDB).

**Process View:**

* [Update VVE Berth Time & Dock](level-2/process-view/ssd-update-vve.puml)

---

### Level 3 - Component (Module Level)

Shows component-level interactions across the SPA and OEM update services.

**Process View:**

* [Update VVE Berth Time & Dock](level-3/process-view/ssd-update-vve.puml)

---

### Level 4 - Code (Implementation & Logical Level)

**Implementation View:**

* [Frontend Implementation](level-4/implementation-view/frontend_implementation_view.puml)

**Logical View:**

* [Backend Logical View](level-4/logical-view/backend_logical_view.puml)

**Process View:**

* [Update VVE with Audit & Discrepancy Detection](level-4/process-view/sd-update-vve.puml)

**Key Implementation Details (matching code):**

* **Update Endpoint**: `PUT /api/vessel-visit-executions/:id` accepts `berthingTime` and `actualUsedDockId`.
* **User Context**: Extracted from JWT token or headers (`x-user-id`, `x-user-name`) for audit trail.
* **Discrepancy Detection**: Service compares `actualUsedDockId` vs. `assignedDockId` (cached from VVN):
  * If different → generates `dockDiscrepancyNote` with warning message.
  * If same (after correction) → clears `dockDiscrepancyNote`.
* **Audit Log**: Each field change appends an entry to `updateLog` array:
  ```typescript
  {
    timestamp: Date,
    userId: string,
    userName: string,
    field: string,
    oldValue: any,
    newValue: any,
    note: string
  }
  ```
* **Metrics Calculation**: System recalculates KPIs after update:
  * `waitingForBerthingMinutes` = berthingTime - actualArrivalTime
  * `berthOccupancyMinutes` = unberthingTime - berthingTime

---

## VVE Data Model

### Core Fields
| Field | Type | Description |
|-------|------|-------------|
| `id` | string | Unique VVE ID (e.g., "VVE-0001") |
| `vvnId` | number | Reference to approved Vessel Visit Notification |
| `vesselIdentifier` | string | IMO number or vessel identifier |
| `status` | enum | InProgress / Completed / Cancelled |

### Time Tracking Fields (US 4.1.8)
| Field | Type | Description |
|-------|------|-------------|
| `actualArrivalTime` | Date | When vessel actually arrived at port |
| `berthingTime` | Date | **When vessel berthed at dock (US 4.1.8)** |
| `unberthingTime` | Date | When vessel left the dock |
| `actualDepartureTime` | Date | When vessel departed from port |

### Dock Assignment Fields (US 4.1.8)
| Field | Type | Description |
|-------|------|-------------|
| `assignedDockId` | number | Planned dock from VVN (cached for comparison) |
| `actualUsedDockId` | number | **Actual dock used (US 4.1.8)** |
| `dockDiscrepancyNote` | string | **Auto-generated warning when docks differ** |

### Audit Trail
| Field | Type | Description |
|-------|------|-------------|
| `updateLog` | array | **Timestamped log of all changes (US 4.1.8)** |
| `createdByUserId` | string | User who created the VVE |
| `createdByName` | string | Name of creator |
| `createdAt` | Date | Creation timestamp |

---

## Update API Specification

### Endpoint
```http
PUT /api/vessel-visit-executions/:id
Content-Type: application/json
Authorization: Bearer <JWT_TOKEN>
```

### Request Body (US 4.1.8 Fields)
```json
{
  "berthingTime": "2026-01-15T14:30:00Z",
  "actualUsedDockId": 3,
  "status": "InProgress",
  "notes": "Vessel berthed successfully"
}
```

### Response (Success - 200 OK)
```json
{
  "id": "VVE-0001",
  "vvnId": 123,
  "vesselIdentifier": "IMO9876543",
  "actualArrivalTime": "2026-01-15T12:00:00Z",
  "berthingTime": "2026-01-15T14:30:00Z",
  "actualUsedDockId": 3,
  "assignedDockId": 2,
  "dockDiscrepancyNote": "⚠️ DOCK DISCREPANCY: Vessel was assigned to Dock 2 but actually used Dock 3. Logged at 2026-01-15T14:35:00Z by John Doe.",
  "status": "InProgress",
  "updateLog": [
    {
      "timestamp": "2026-01-15T14:35:00Z",
      "userId": "user@example.com",
      "userName": "John Doe",
      "field": "berthingTime",
      "oldValue": null,
      "newValue": "2026-01-15T14:30:00Z",
      "note": "Berthing time updated"
    },
    {
      "timestamp": "2026-01-15T14:35:00Z",
      "userId": "user@example.com",
      "userName": "John Doe",
      "field": "actualUsedDockId",
      "oldValue": null,
      "newValue": 3,
      "note": "Actual dock assignment updated"
    },
    {
      "timestamp": "2026-01-15T14:35:00Z",
      "userId": "user@example.com",
      "userName": "John Doe",
      "field": "dockDiscrepancyNote",
      "oldValue": "",
      "newValue": "⚠️ DOCK DISCREPANCY: ...",
      "note": "Automatic warning for dock discrepancy"
    }
  ],
  "metrics": {
    "waitingForBerthingMinutes": 150,
    "berthOccupancyMinutes": null,
    "turnaroundTimeMinutes": null,
    "arrivalDelayMinutes": 30,
    "departureDelayMinutes": null
  },
  "createdByUserId": "admin@port.com",
  "createdByName": "Admin User",
  "createdAt": "2026-01-15T10:00:00Z"
}
```

---

## Discrepancy Detection Logic

### Automatic Warning Generation
When `actualUsedDockId` is updated and differs from `assignedDockId`:

1. **Generate Warning Message**:
   ```
   ⚠️ DOCK DISCREPANCY: Vessel was assigned to Dock {assignedDockId} 
   but actually used Dock {actualUsedDockId}. 
   Logged at {timestamp} by {userName}.
   ```

2. **Store in `dockDiscrepancyNote` field**

3. **Add to `updateLog` with automatic note**

4. **Log warning to console** for operational monitoring

### Clearing Discrepancy
If `actualUsedDockId` is later corrected to match `assignedDockId`:
- `dockDiscrepancyNote` is cleared (set to empty string)
- Update is still logged in `updateLog`

---

## Frontend Components (Implementation)

### VVE Management Page
- Displays list of in-progress VVEs
- Allows selection of VVE to update

### Update VVE Dialog/Form
- Input fields for `berthingTime` (datetime picker)
- Input field for `actualUsedDockId` (dock selector)
- Displays planned dock (`assignedDockId`) for reference
- Shows warning badge if discrepancy exists
- Submit button triggers API call

### Audit Log Viewer
- Displays `updateLog` entries in chronological order
- Shows timestamp, user, field changed, old/new values
- Highlights discrepancy warnings

---

## Metrics Impact

Updating berth time enables calculation of:

| Metric | Formula | Description |
|--------|---------|-------------|
| **Waiting for Berthing** | berthingTime - actualArrivalTime | Time vessel waited before berthing |
| **Berth Occupancy** | unberthingTime - berthingTime | Time dock was occupied |
| **Turnaround Time** | actualDepartureTime - actualArrivalTime | Total time in port |

These metrics are recalculated and returned with every VVE response.

---

## Related User Stories

- **US 4.1.6**: Create VVE - Creates the initial VVE record that this story updates
- **US 4.1.7**: List/Search VVEs - Displays VVEs that can be selected for update
- **US 4.1.9**: Monitor Execution - Uses berth time data for tracking progress
- **US 4.1.10**: Record Incidents - May reference dock discrepancies

---

## Technical Notes

### User Context Extraction
The system extracts user info from:
1. **JWT Token** (preferred): Decodes `sub`, `name`, `email` claims
2. **Headers** (fallback): `x-user-id`, `x-user-name`
3. **Default**: Falls back to "anonymous" if neither available

### MongoDB Update Pattern
Uses Mongoose `findOne()` → modify → `save()` pattern to:
- Enable pre/post save hooks
- Support audit log appending
- Trigger change detection logic

### Timestamp Precision
All timestamps use JavaScript `Date` objects stored as MongoDB ISODate, ensuring:
- Consistent timezone handling (UTC)
- Millisecond precision
- Easy metric calculations

### Performance Considerations
- Update operations are optimized with selective field updates
- Indexes on `id`, `vvnId`, `status` for fast lookups
- Metrics calculated on-demand (not stored) for data consistency

