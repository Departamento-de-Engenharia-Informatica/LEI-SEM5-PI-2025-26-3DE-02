# US 4.1.10 — Search and List VVEs (Sprint C Documentation)

> **Sprint C Architecture Documentation**
> This directory contains the C4+1 architectural views for US 4.1.10, following the same monochrome styling pattern used in Sprint C (US4.1.3, US4.1.5).

## Overview

A **Logistics Operator** searches and lists **Vessel Visit Executions (VVEs)** over a given period or for a specific vessel to review execution history and analyze performance.

In the implemented architecture, the **OEM module** (Node.js API) provides filtering by **date range**, **vessel**, and **execution status**. The SPA displays results in both **tabular** and **timeline** views, including key **execution metrics** such as turnaround time, berth occupancy, waiting time, and delays.

### Key Scenarios

1. **Search by Date Range**: Operator selects start and end dates; SPA queries and displays matching VVEs.
2. **Search by Vessel**: Operator enters vessel identifier; SPA filters VVEs for that vessel.
3. **Filter by Status**: Operator selects status (InProgress, Completed, Cancelled).
4. **View Timeline**: Operator switches to timeline view for visual execution history.
5. **View Metrics**: Operator clicks a VVE to see detailed performance metrics.

### Acceptance Criteria Coverage (as implemented)

* **REST API** supports filtering VVEs by date range (`fromDate`, `toDate`), vessel (`vesselIdentifier`), and status.
* **SPA** presents data in **tabular view** (VesselVisitExecutionTable) and **timeline view** (VveTimelineView).
* Results include key **execution metrics**:
  - Total turnaround time
  - Berth occupancy time
  - Waiting time for berthing
  - Arrival delays
  - Departure delays

---

## Architecture Documentation (C4+1)

### Level 1 - Context (System Level)

High-level view of the operator searching and listing VVEs with metrics.

**Process View:**

* [Search & List VVEs](level-1/process-view/ssd-search-list-vve.puml)

---

### Level 2 - Container (Application Level)

Shows the main containers involved: React SPA, OEM Node.js API, MongoDB.

**Process View:**

* [Search & List VVEs](level-2/process-view/ssd-search-list-vve.puml)

---

### Level 3 - Component (Module Level)

Shows component-level interactions across the SPA and OEM services.

**Process View:**

* [Search & List VVEs](level-3/process-view/ssd-search-list-vve.puml)

---

### Level 4 - Code (Implementation & Logical Level)

**Implementation View:**

* [Frontend Implementation](level-4/implementation-view/frontend_implementation_view.puml)

**Logical View:**

* [Backend Logical View](level-4/logical-view/backend_logical_view.puml)

**Process View:**

* [Search & List VVEs](level-4/process-view/sd-search-list-vve.puml)

**Key Implementation Details (matching code):**

* **Query API**: OEM `GET /api/vessel-visit-executions` accepts query parameters: `fromDate`, `toDate`, `vesselIdentifier`, `status`.
* **Metrics Calculation**: Service calculates turnaround time, berth occupancy, waiting time, and delays from VVE timestamps.
* **Frontend Hook**: `useVesselVisitExecutionList()` manages filter state with debouncing for text inputs.
* **Views**: Table view (`VesselVisitExecutionTable`) and timeline view (`VveTimelineView`) for visual analysis.

---

## Query Parameters

The OEM API endpoint `/api/vessel-visit-executions` supports the following query parameters:

| Parameter | Type | Description |
|-----------|------|-------------|
| `fromDate` | string (ISO date) | Filter VVEs from this date onwards (inclusive) |
| `toDate` | string (ISO date) | Filter VVEs up to this date (inclusive) |
| `vesselIdentifier` | string | Filter VVEs by vessel identifier (case-insensitive match) |
| `status` | string | Filter by status (InProgress, Completed, Cancelled) |

**Example Queries:**

```http
# List all VVEs for a date range
GET /api/vessel-visit-executions?fromDate=2026-01-01&toDate=2026-01-31

# Search VVEs for a specific vessel
GET /api/vessel-visit-executions?vesselIdentifier=MSC-GULSUN

# Filter by status
GET /api/vessel-visit-executions?status=Completed

# Combined filters
GET /api/vessel-visit-executions?fromDate=2026-01-01&toDate=2026-01-31&vesselIdentifier=MAERSK&status=InProgress
```

---

## Execution Metrics

Each VVE includes calculated performance metrics:

| Metric | Formula | Description |
|--------|---------|-------------|
| **Turnaround Time** | `actualDeparture - actualArrival` | Total time vessel spent at port |
| **Berth Occupancy** | `unberthingTime - berthingTime` | Time vessel occupied the berth |
| **Waiting Time** | `berthingTime - actualArrival` | Time vessel waited for berth |
| **Arrival Delay** | `actualArrival - estimatedArrival` | Delay in vessel arrival |
| **Departure Delay** | `actualDeparture - estimatedDeparture` | Delay in vessel departure |

---

## Frontend Components

### VesselVisitExecutionsPage
Main page component that orchestrates VVE search and display:
- Manages filter state (date range, vessel search, status)
- Supports table and timeline view modes
- Provides VVE details dialog

### useVesselVisitExecutionList Hook
Custom hook that encapsulates search logic:
- Debounced filters for vessel and date range
- Builds query parameters from filter state
- Client-side text search for additional filtering

### VveTimelineView Component
Timeline visualization of VVEs:
- Shows arrival → berthing → unberthing → departure progression
- Visual comparison of planned vs actual times
- Highlights delays and discrepancies

---

## Data Flow

1. **User Input**: Operator enters search criteria (date range, vessel, status)
2. **Debouncing**: Text filters are debounced (500ms for vessel, 800ms for dates)
3. **Query Building**: Hook constructs query parameters from filter state
4. **API Request**: GET request to OEM `/api/vessel-visit-executions` endpoint
5. **Metrics Calculation**: Service calculates performance metrics from timestamps
6. **Response**: VVEs with metrics returned as JSON array
7. **Display**: SPA renders in table or timeline view
8. **Details**: Clicking a VVE shows detailed metrics dialog

---

## Related User Stories

- **US 4.1.7**: Create VVE - Initial VVE creation from VVN
- **US 4.1.8**: Record Berthing - Updates berthing timestamps
- **US 4.1.13**: Record Incidents - Incidents affecting VVE execution

---

## Technical Notes

- **Debouncing**: Vessel filter debounced at 500ms, date range at 800ms to reduce API calls
- **Caching**: React Query caches results for efficient re-fetching
- **Metrics**: All metrics calculated in backend service from stored timestamps
- **Timeline**: Uses React components to visualize execution progression
- **Indexes**: MongoDB indexes on `actualArrivalTime`, `vesselIdentifier`, `status` optimize queries
