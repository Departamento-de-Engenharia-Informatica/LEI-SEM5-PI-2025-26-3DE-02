# US 4.1.4 — Manually Update an Operation Plan (Sprint C Documentation)

> **Sprint C Architecture Documentation**
> This directory contains the C4+1 architectural views for US 4.1.4, following the same monochrome styling pattern used in Sprint B (US2.2.11).

## Overview

A **Logistics Operator** manually updates an **Operation Plan** (for a given VVN) to accommodate last-minute changes (resources, timing, location).

In the implemented solution, Operation Plans are persisted in the **OEM module** (Node.js API + MongoDB). The SPA provides a details dialog and a task editor that:

* requires a **reason for change**,
* calls OEM **update endpoints**,
* shows **conflict warnings** returned by the API (HTTP 409 with conflict list).

### Key Scenarios

1. **Open Operation Plan**: Operator lists and opens an existing plan.
2. **Edit Task**: Operator edits key task fields (time window, dock/location, assigned resources).
3. **Validate & Save**: OEM validates, logs changes with metadata, and rejects updates that introduce conflicts.

### Acceptance Criteria Coverage (as implemented)

* REST API provides update endpoints:
  * `PUT /api/operationplans/:id` (plan-level updates)
  * `PUT /api/operationplans/:id/tasks/:taskId` (task-level updates)
* SPA allows editing key plan fields at task level (dock/location, start/end time, resources including staff/cranes/storage).
* Changes validated and logged (`changeLog`: date, author, reason; plus change description).
* API detects conflicts and reports them as `409 Conflict`; SPA surfaces conflicts to the user.

---

## Architecture Documentation (C4+1)

### Level 1 - Context (System Level)

**Process View:**

* [Update Operation Plan](level-1/process-view/ssd-update.puml)

---

### Level 2 - Container (Application Level)

**Process View:**

* [Update Operation Plan](level-2/process-view/ssd-update.puml)

---

### Level 3 - Component (Module Level)

**Process View:**

* [Update Operation Plan](level-3/process-view/ssd-update.puml)

---

### Level 4 - Code (Implementation & Logical Level)

**Implementation View:**

* [Frontend Implementation](level-4/implementation-view/frontend_implementation_view.puml)

**Logical View:**

* [Backend Logical View](level-4/logical-view/backend_logical_view.puml)

**Process View:**

* [Update Operation Plan Task](level-4/process-view/sd-update-operation-plan-task.puml)

**Key Implementation Details (matching code):**

* **SPA edit**: `OperationPlanDetailsDialog` opens `EditOperationTaskDialog` which requires `changeReason`.
* **OEM validation**:
  * rejects invalid time windows (end < start)
  * checks cross-plan resource overlaps (cranes/staff/etc.) on the same day
  * checks VVN timing consistency against backend `GET /vessel-visits/{vvnId}` (arrival/departure)
* **Audit logging**: OEM appends a `changeLog` entry with `changedAt`, `changedBy*`, `reason`, and a change summary.
