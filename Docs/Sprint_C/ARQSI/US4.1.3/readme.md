# US 4.1.3 — Search and List Operation Plans (Sprint C Documentation)

> **Sprint C Architecture Documentation**
> This directory contains the C4+1 architectural views for US 4.1.3, following the same monochrome styling pattern used in Sprint B (US2.2.11) and Sprint C (US4.1.2).

## Overview

A **Logistics Operator** searches and lists **Operation Plans** for a given day or period to quickly review all scheduled activities within that timeframe.

In the implemented architecture, the **OEM module** (Node.js API) provides a flexible REST API endpoint that supports querying Operation Plans by **date range** and/or **vessel identifier**. The SPA displays the results in a **searchable and filterable table** showing plan summaries (e.g., vessel, dock, start/end time, assigned resources). Results are **sortable** by multiple fields (e.g., start time, vessel name, algorithm).

### Key Scenarios

1. **Search by Date Range**: Operator selects start and end dates; SPA queries the OEM API and displays matching plans.
2. **Search by Vessel**: Operator enters a vessel identifier; SPA filters plans related to that vessel.
3. **Sort and Filter Results**: Operator can sort by various fields (target date, created date, status, algorithm) and filter by status.

### Acceptance Criteria Coverage (as implemented)

* **REST API** supports querying Operation Plans by date range (`startDate`, `endDate`) and/or vessel identifier (`vesselId`).
* **SPA** provides a searchable and filterable table showing plan summaries with key information (vessel, dock, start/end time, assigned resources).
* Results are **sortable** by multiple fields: `targetDate`, `createdAt`, `status`, `algorithm`.
* The system includes both **ascending** and **descending** sort orders.

---

## Architecture Documentation (C4+1)

### Level 1 - Context (System Level)

High-level view of the operator searching and listing Operation Plans.

**Process View:**

* [Search & List Operation Plans](level-1/process-view/ssd-search-list.puml)

---

### Level 2 - Container (Application Level)

Shows the main containers involved: React SPA, OEM Node.js API (MongoDB).

**Process View:**

* [Search & List Operation Plans](level-2/process-view/ssd-search-list.puml)

---

### Level 3 - Component (Module Level)

Shows component-level interactions across the SPA and OEM query services.

**Process View:**

* [Search & List Operation Plans](level-3/process-view/ssd-search-list.puml)

---

### Level 4 - Code (Implementation & Logical Level)

**Implementation View:**

* [Frontend Implementation](level-4/implementation-view/frontend_implementation_view.puml)

**Logical View:**

* [Backend Logical View](level-4/logical-view/backend_logical_view.puml)

**Process View:**

* [Search & List Operation Plans](level-4/process-view/sd-search-list-operation-plans.puml)

**Key Implementation Details (matching code):**

* **Search/Filter**: SPA uses `useOperationPlanList()` hook with filter state for `startDate`, `endDate`, `vesselSearch`, and `statusFilter`.
* **Query API**: OEM `GET /api/operationplans` accepts query parameters: `startDate`, `endDate`, `vvnId`, `vesselId`, `status`, `sortBy`, `sortOrder`.
* **Sorting**: Client-side sort controls toggle between `asc` and `desc` for fields like `targetDate`, `createdAt`, `status`, `algorithm`.
* **Results Display**: `OperationPlansPage` renders a table (`OperationPlanTable`) showing plan summaries with vessel info, target date, status, and quick actions.
* **Details View**: Clicking a plan row opens `OperationPlanDetailsDialog` showing full plan details including all tasks and assigned resources.

---

## Query Parameters

The OEM API endpoint `/api/operationplans` supports the following query parameters:

| Parameter | Type | Description |
|-----------|------|-------------|
| `targetDate` | string (ISO date) | Filter plans for a specific date (exact match) |
| `startDate` | string (ISO date) | Filter plans from this date onwards (inclusive) |
| `endDate` | string (ISO date) | Filter plans up to this date (inclusive) |
| `vvnId` | string | Filter plans by Vessel Visit Notification ID |
| `vesselId` | string | Filter plans by vessel identifier (case-insensitive partial match) |
| `status` | string | Filter plans by status (Draft, Approved, InExecution, Completed, Cancelled) |
| `sortBy` | string | Sort field: `targetDate`, `createdAt`, `status`, `algorithm` |
| `sortOrder` | string | Sort order: `asc` or `desc` (default: `desc`) |

**Example Queries:**

```http
# List all plans for a specific day
GET /api/operationplans?targetDate=2026-01-15

# List all plans in a date range
GET /api/operationplans?startDate=2026-01-10&endDate=2026-01-20

# Search plans for a specific vessel
GET /api/operationplans?vesselId=MSC-GULSUN

# Filter by status and sort by creation date
GET /api/operationplans?status=Draft&sortBy=createdAt&sortOrder=asc

# Combined filters
GET /api/operationplans?startDate=2026-01-10&endDate=2026-01-20&vesselId=MAERSK&sortBy=targetDate&sortOrder=desc
```

---

## Frontend Components

### OperationPlansPage
Main page component that orchestrates the search and list functionality:
- Manages filter state (date range, vessel search, status)
- Displays search controls and filters
- Renders the operation plans table
- Provides plan details dialog

### useOperationPlanList Hook
Custom hook that encapsulates the search and list logic:
- Manages filter state
- Builds query parameters
- Fetches data using React Query
- Provides sort functionality
- Includes filter clearing utility

### OperationPlanTable Component
Table component displaying plan summaries:
- Shows key plan information
- Sortable columns
- Row click to open details
- Status badges
- Quick action buttons

---

## Data Flow

1. **User Input**: Operator enters search criteria (date range, vessel, status)
2. **Query Building**: `useOperationPlanList` hook constructs query parameters from filter state
3. **API Request**: React Query executes GET request to OEM `/api/operationplans` endpoint
4. **Database Query**: OEM service builds MongoDB query with filters and sorting
5. **Response**: Plans are returned as JSON array
6. **Display**: SPA renders plans in table format with sorting and filtering controls
7. **Interaction**: Operator can click plan rows to view full details

---

## Related User Stories

- **US 4.1.2**: Generate and Store Operation Plans - Creates the plans that this story searches
- **US 4.1.4**: Update Operation Plans - Allows modification of plans found through this search
- **US 4.1.5**: Monitor Execution - Uses search results to track plan execution

---

## Technical Notes

- **Caching**: React Query caches results for 30 seconds to reduce API calls
- **Date Handling**: All dates are stored and queried in UTC format
- **Sorting**: Default sort is by `targetDate` descending (newest first)
- **Vessel Search**: Supports partial case-insensitive matching for flexibility
- **Performance**: MongoDB indexes on `targetDate` and `vesselExternalId` optimize query performance

