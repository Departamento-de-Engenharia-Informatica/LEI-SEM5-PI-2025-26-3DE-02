# US 4.1.5 — Identify VVNs Without Operation Plans (Sprint C Documentation)

> **Sprint C Architecture Documentation**
> This directory contains the C4+1 architectural views for US 4.1.5, following the same monochrome styling pattern used in Sprint C (US4.1.3, US4.1.4).

## Overview

A **Logistics Operator** identifies **Vessel Visit Notifications (VVNs)** that do not yet have an associated **Operation Plan**, so that missing plans can be easily detected and regenerated.

In the implemented architecture, the **OEM module** (Node.js API) provides:
1. An endpoint to **check for missing plans** (`GET /api/operationplans/check-missing`)
2. An endpoint to **regenerate plans** (`POST /api/operationplans/regenerate`)

The SPA displays missing VVNs in a dedicated **"Missing Plans" tab** within the Operation Plans page, allowing operators to trigger bulk regeneration with a selected scheduling algorithm.

### Key Scenarios

1. **View Missing Plans**: Operator navigates to the "Missing Plans" tab; SPA queries the OEM API and displays VVNs without associated plans.
2. **Trigger Regeneration**: Operator selects a target date and algorithm, confirms the warning (overwrites existing plans), and triggers regeneration.
3. **View Regeneration Result**: SPA displays metadata (plans created, algorithm used, author, timestamp).

### Acceptance Criteria Coverage (as implemented)

* **REST API** includes endpoint returning VVNs without an associated Operation Plan (`GET /api/operationplans/check-missing?date=...`).
* **SPA** displays these VVNs in a dedicated **"Missing Plans" tab**.
* Operator can trigger **regeneration of all Operation Plans** for a day using a selected algorithm.
* **Metadata recorded**: creation date, author (user ID + name), algorithm used.
* **Warning displayed** that regeneration will overwrite existing plans before confirmation.

---

## Architecture Documentation (C4+1)

### Level 1 - Context (System Level)

High-level view of the operator identifying missing plans and triggering regeneration.

**Process View:**

* [Identify Missing Plans](level-1/process-view/ssd-identify-missing-plans.puml)

---

### Level 2 - Container (Application Level)

Shows the main containers involved: React SPA, OEM Node.js API, MongoDB.

**Process View:**

* [Identify Missing Plans](level-2/process-view/ssd-identify-missing-plans.puml)

---

### Level 3 - Component (Module Level)

Shows component-level interactions across the SPA and OEM services.

**Process View:**

* [Identify Missing Plans](level-3/process-view/ssd-identify-missing-plans.puml)

---

### Level 4 - Code (Implementation & Logical Level)

**Implementation View:**

* [Frontend Implementation](level-4/implementation-view/frontend_implementation_view.puml)

**Logical View:**

* [Backend Logical View](level-4/logical-view/backend_logical_view.puml)

**Process View:**

* [Identify Missing Plans](level-4/process-view/sd-identify-missing-plans.puml)

**Key Implementation Details (matching code):**

* **Check Missing**: OEM `GET /api/operationplans/check-missing` compares approved VVNs against existing plans.
* **Regeneration**: OEM `POST /api/operationplans/regenerate` deletes existing plans and creates new ones.
* **Metadata**: `regeneratedAt`, `regeneratedByUserId`, `regeneratedByName`, `algorithm` stored with each plan.
* **Frontend**: `MissingPlansTab.tsx` with `useMissingPlans()` hook handles display and regeneration.

---

## API Endpoints

### Check Missing Plans

```http
GET /api/operationplans/check-missing?date=2026-01-15
```

**Response:**
```json
{
  "missingPlans": [
    {
      "vvnId": 1001,
      "vesselName": "MSC GULSUN",
      "vesselExternalId": "IMO9876543",
      "estimatedArrival": "2026-01-15T08:00:00Z",
      "estimatedDeparture": "2026-01-15T18:00:00Z",
      "assignedDockId": 3
    }
  ]
}
```

### Regenerate Operation Plans

```http
POST /api/operationplans/regenerate
Content-Type: application/json

{
  "targetDate": "2026-01-15",
  "algorithm": "greedy"
}
```

**Response:**
```json
{
  "plansCreated": 5,
  "previousPlanCount": 3,
  "regeneratedAt": "2026-01-15T10:30:00Z",
  "regeneratedByUserId": "user-123",
  "regeneratedByName": "John Operator",
  "algorithm": "greedy"
}
```

---

## Frontend Components

### MissingPlansTab
Component that displays VVNs without operation plans:
- Fetches missing plans on mount
- Groups VVNs by date
- Provides "Regenerate Plans" button
- Shows confirmation warning dialog
- Displays regeneration result with metadata

### useMissingPlans Hook
Custom hook that encapsulates missing plans logic:
- `data`: Array of VVNs without plans
- `isLoading`, `error`: Query state
- `regenerate(request)`: Triggers regeneration
- `regenerationResult`: Success response with metadata
- `isRegenerating`: Mutation loading state

---

## Data Flow

1. **Load Missing Plans**: SPA queries OEM for VVNs without plans for a given date
2. **Display**: Table shows VVN details (vessel, times, dock)
3. **User Action**: Operator clicks "Regenerate Plans"
4. **Warning**: Dialog warns that existing plans will be overwritten
5. **Confirmation**: Operator selects algorithm and confirms
6. **Regeneration**: OEM deletes existing plans, generates new ones, records metadata
7. **Result**: SPA displays success message with plan count and metadata

---

## Related User Stories

- **US 4.1.2**: Generate and Store Operation Plans - Initial plan generation
- **US 4.1.3**: Search and List Operation Plans - View existing plans
- **US 4.1.4**: Update Operation Plans - Modify individual plans

---

## Technical Notes

- **Regeneration Metadata**: All regenerated plans include `regeneratedAt`, `regeneratedByUserId`, `regeneratedByName`, and `algorithm` fields.
- **Warning**: Frontend displays clear warning that regeneration will overwrite all existing plans for the target date.
- **Algorithm Selection**: Operators can choose from available scheduling algorithms (e.g., greedy, optimized).
- **Audit Trail**: Regeneration creates a note in plan metadata documenting previous plan count and regeneration details.
