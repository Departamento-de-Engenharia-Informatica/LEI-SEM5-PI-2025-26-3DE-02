# US 4.1.13 — Incident Management (Sprint C Documentation)

> **Sprint C Architecture Documentation**
> This directory contains the C4+1 architectural views for US 4.1.13, following the same monochrome styling pattern.

## Overview

A **Logistics Operator** records and manages **incidents** that affect the execution of port operations, so that delays and operational disruptions can be accurately tracked, scoped, and analyzed.

In the implemented architecture, the **OEM module** (Node.js API) provides full CRUD operations for incidents. The SPA allows filtering/listing incidents, associating VVEs, and resolving incidents with automatic duration calculation.

### Key Scenarios

1. **Report Incident**: Operator creates incident with type, severity, description, and affected VVEs.
2. **Filter/List Incidents**: Operator views incidents filtered by status, severity, date range.
3. **Associate VVEs**: Operator links incident to specific ongoing, upcoming, or all VVEs.
4. **Resolve Incident**: Operator sets end time, duration is auto-calculated.
5. **Delete Incident**: Operator removes incident record.

### Acceptance Criteria Coverage (as implemented)

* **CRUD operations** available via REST API (`POST`, `GET`, `PUT`, `DELETE /api/incidents`).
* **SPA** allows filtering by status (Active/Resolved), severity, date range.
* **VVE association**: Multi-select with Command palette, badges for selected VVEs.
* **Active incidents** highlighted with status icons in table.
* **Incident record fields**: UUID id, incidentTypeId, start/end timestamps, severity level (Minor/Major/Critical), description, creator user ID, affectedVVEs array.
* **Scope options**: Global (all VVEs), Specific (selected), Upcoming (planned).
* **Duration auto-calculated**: `durationMinutes = (endTime - startTime) / 60000` when resolved.

---

## Architecture Documentation (C4+1)

### Level 1 - Context (System Level)

High-level view of operator managing incidents through the Port Management System.

**Process View:**

* [Incident Management](level-1/process-view/ssd-incident-management.puml)

---

### Level 2 - Container (Application Level)

Shows the main containers: React SPA, OEM Node.js API, MongoDB.

**Process View:**

* [Incident Management](level-2/process-view/ssd-incident-management.puml)

---

### Level 3 - Component (Module Level)

Component-level interactions across React components, hooks, and OEM services.

**Process View:**

* [Incident Management](level-3/process-view/ssd-incident-management.puml)

---

### Level 4 - Code (Implementation & Logical Level)

**Implementation View:**

* [Frontend Implementation](level-4/implementation-view/frontend_implementation_view.puml)

**Logical View:**

* [Backend Logical View](level-4/logical-view/backend_logical_view.puml)

**Process View:**

* [Incident Management](level-4/process-view/sd-incident-management.puml)

**Key Implementation Details:**

* **ID Generation**: UUID via `uuid()` function.
* **Status Flow**: Created as "Active" → Set endTime → "Resolved".
* **Duration**: Auto-calculated on resolve: `Math.floor((endTime - startTime) / 60000)`.
* **VVE Validation**: Incident times must be within VVE arrival/departure bounds.
* **Scope**: Global, Specific, or Upcoming VVEs.

---

## API Endpoints

### POST /api/incidents

Creates a new incident.

**Request Body:**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `incidentTypeId` | string | Yes | Reference to incident type |
| `title` | string | Yes | Short summary |
| `description` | string | Yes | Detailed description |
| `severity` | string | Yes | Minor, Major, or Critical |
| `startTime` | string (ISO) | Yes | When incident started |
| `affectedVVEs` | string[] | No | VVE IDs affected |
| `scope` | string | No | Global, Specific, or Upcoming |

**Response (201):** Created incident with UUID id, status: "Active".

---

### GET /api/incidents

Lists incidents with optional filters.

**Query Parameters:**

| Parameter | Type | Description |
|-----------|------|-------------|
| `status` | string | Filter by Active or Resolved |
| `severity` | string | Filter by Minor, Major, Critical |
| `fromDate` | string (ISO) | Start date range |
| `toDate` | string (ISO) | End date range |

---

### PUT /api/incidents/{id}

Updates an incident. If `endTime` provided, marks as Resolved and calculates duration.

**Request Body:**

| Field | Type | Description |
|-------|------|-------------|
| `title` | string | Updated title |
| `description` | string | Updated description |
| `severity` | string | Updated severity |
| `affectedVVEs` | string[] | Updated VVE list |
| `endTime` | string (ISO) | Resolution time (auto-sets Resolved) |
| `status` | string | Force status (Active/Resolved) |

---

### DELETE /api/incidents/{id}

Deletes an incident. Returns 204 No Content.

---

## Frontend Components

### IncidentsPage
Main page with:
- Status/Severity filter dropdowns
- Incident table with status icons, severity badges
- Active incidents highlighted
- Actions: Edit, Resolve, Delete

### IncidentDialog
Create/Edit dialog with:
- Incident type and severity selects
- VVE multi-select (Command palette with search)
- Start/End time pickers
- VVE time bound validation

### ResolveIncidentDialog
Quick resolve with end time picker.

---

## Data Flow

1. **Create**: Form → validate → POST → UUID generated → status=Active
2. **List**: Filter state → GET with query params → render table
3. **Associate VVEs**: Multi-select → update affectedVVEs array
4. **Resolve**: Set endTime → calculate duration → status=Resolved
5. **Delete**: Confirm → DELETE → remove from list

---

## Related User Stories

- **US 4.1.7**: Create VVE - VVEs that can be affected by incidents
- **US 4.1.8**: Update VVE - VVE execution details
- **US 4.1.14**: Incident Types - Types referenced by incidents

---

## Technical Notes

- **ID Pattern**: UUID via `uuid()` package (e.g., `550e8400-e29b-41d4-a716-446655440000`)
- **Duration Calculation**: Automatic on resolve, stored as `durationMinutes`
- **VVE Validation**: Start time >= earliest VVE arrival, End time <= latest VVE departure
- **Indexes**: MongoDB indexes on `status`, `severity`, `startTime` for query performance
- **Scope Enum**: Global (all), Specific (selected), Upcoming (planned)
