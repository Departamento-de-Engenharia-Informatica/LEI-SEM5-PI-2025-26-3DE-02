# US 4.1.15 — Record and Manage Complementary Tasks (Sprint C Documentation)

> **Sprint C Architecture Documentation**
> This directory contains the C4+1 architectural views for US 4.1.15, following the same monochrome styling pattern used in Sprint B (US2.2.11) and Sprint C (US4.1.2, US4.1.3, US4.1.8, US4.1.12).

## Overview

A **Logistics Operator** records and manages **Complementary Tasks** performed during vessel visits to track non-cargo activities (e.g., inspections, cleaning, maintenance) and correlate them with operational efficiency.

In the implemented architecture, the **OEM module** (Node.js API) provides a complete REST API for CRUD operations on Complementary Tasks. The system supports tasks that run in parallel with cargo operations or temporarily suspend them, with clear tracking of operational impact.

### Key Scenarios

1. **Create Complementary Task**: Operator logs a non-cargo activity with category, responsible team, time window, and operational impact flag.
2. **Update Task**: Operator updates task details, completion status, or end time.
3. **Query Tasks**: Operator filters tasks by vessel, date range, status, or operational impact.
4. **Highlight Impacting Tasks**: System highlights ongoing tasks that are currently suspending cargo operations.
5. **Track Efficiency**: Tasks are correlated with VVE data to analyze operational efficiency.

### Acceptance Criteria Coverage (as implemented)

* **Task Types**:
  * ✅ **Runs in parallel** with cargo operations (`impactsOperations: false`) - e.g., inspection
  * ✅ **Suspends cargo operations** until concluded (`impactsOperations: true`) - e.g., maintenance, safety procedure
* **Full CRUD operations** available via REST API:
  * `POST /api/complementary-tasks` - Create
  * `GET /api/complementary-tasks` - List with filters
  * `GET /api/complementary-tasks/:id` - Get by ID
  * `PUT /api/complementary-tasks/:id` - Update
  * `DELETE /api/complementary-tasks/:id` - Delete
* **SPA interface** (proposed):
  * Simple form to log/edit tasks
  * Filtering by vessel, date range, status
  * **Highlighting** ongoing tasks impacting operations (`GET /api/complementary-tasks/impacting/ongoing`)
* **Required fields** for each task:
  * ✅ `id`: Unique generated UUID
  * ✅ `categoryId`: Reference to Complementary Task Category
  * ✅ `responsibleTeam`: Team or service responsible
  * ✅ `startTime` & `endTime`: Time window (timestamps)
  * ✅ `completionStatus`: Ongoing / Completed / Cancelled
  * ✅ `vveId`: Reference to VVE (vessel visit execution)
  * ✅ `impactsOperations`: Boolean flag for operational impact

---

## Architecture Documentation (C4+1)

### Level 1 - Context (System Level)

High-level view of the operator managing complementary tasks.

**Process View:**

* [Record & Manage Complementary Tasks](level-1/process-view/ssd-manage-complementary-tasks.puml)

---

### Level 2 - Container (Application Level)

Shows the main containers involved: React SPA, OEM Node.js API (MongoDB).

**Process View:**

* [Record & Manage Complementary Tasks](level-2/process-view/ssd-manage-complementary-tasks.puml)

---

### Level 3 - Component (Module Level)

Shows component-level interactions for CRUD operations and highlighting.

**Process View:**

* [Record & Manage Complementary Tasks](level-3/process-view/ssd-manage-complementary-tasks.puml)

---

### Level 4 - Code (Implementation & Logical Level)

**Implementation View:**

* [Frontend Implementation](level-4/implementation-view/frontend_implementation_view.puml)

**Logical View:**

* [Backend Logical View](level-4/logical-view/backend_logical_view.puml)

**Process View:**

* [Create Complementary Task with Validation](level-4/process-view/sd-manage-complementary-tasks.puml)

**Key Implementation Details (matching code):**

* **Validation**: VVE existence, category existence & active status, time window logic
* **Auto-Status**: `completionStatus` auto-set to 'Completed' if `endTime <= now`
* **Time Constraints**: Task times must be within VVE arrival/departure window
* **Operational Impact Tracking**: `impactsOperations` boolean flag
* **Highlighting Endpoint**: `GET /api/complementary-tasks/impacting/ongoing` returns tasks suspending operations
* **Audit Trail**: `createdByUserId`, `createdByName`, `createdAt`, `updatedAt`

---

## Complementary Task Data Model

### Core Fields
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `id` | string (UUID) | Yes | Unique task identifier |
| `categoryId` | string (UUID) | Yes | Reference to ComplementaryTaskCategory |
| `vveId` | string | Yes | Reference to VesselVisitExecution |
| `responsibleTeam` | string | Yes | Team/service responsible (e.g., "Customs", "Maintenance") |
| `startTime` | Date | Yes | Task start timestamp |
| `endTime` | Date | No | Task end timestamp (null if ongoing) |
| `completionStatus` | enum | Yes | Ongoing / Completed / Cancelled |
| `impactsOperations` | boolean | Yes | **true = suspends cargo ops, false = runs in parallel** |
| `notes` | string | No | Additional notes/remarks |
| `createdByUserId` | string | Yes | User who created the task |
| `createdByName` | string | Yes | Name of creator |
| `createdAt` | Date | Yes | Creation timestamp |
| `updatedAt` | Date | Yes | Last update timestamp |

### Completion Status
- **Ongoing**: Task is currently in progress
- **Completed**: Task has been finished
- **Cancelled**: Task was cancelled before completion

### Operational Impact Flag
The `impactsOperations` boolean field determines:

| Value | Meaning | Examples | Impact |
|-------|---------|----------|--------|
| `false` | Runs in **parallel** with cargo operations | Inspection, Documentation, Crew Change | No suspension of cargo handling |
| `true` | **Suspends** cargo operations until concluded | Maintenance, Safety Procedure, Emergency Repair | Cargo operations halted during task |

---

## API Specification

### Create Complementary Task
```http
POST /api/complementary-tasks
Content-Type: application/json

{
  "categoryId": "category-uuid",
  "vveId": "VVE-0001",
  "responsibleTeam": "Customs Team",
  "startTime": "2026-01-04T10:00:00Z",
  "endTime": "2026-01-04T11:30:00Z",
  "impactsOperations": false,
  "notes": "Routine customs inspection",
  "createdByUserId": "user@example.com",
  "createdByName": "John Doe"
}

Response: 201 Created
{
  "id": "task-uuid",
  "categoryId": "category-uuid",
  "vveId": "VVE-0001",
  "responsibleTeam": "Customs Team",
  "startTime": "2026-01-04T10:00:00Z",
  "endTime": "2026-01-04T11:30:00Z",
  "completionStatus": "Completed",
  "impactsOperations": false,
  "notes": "Routine customs inspection",
  "createdByUserId": "user@example.com",
  "createdByName": "John Doe",
  "createdAt": "2026-01-04T09:45:00Z",
  "updatedAt": "2026-01-04T09:45:00Z"
}
```

### Create Task That Suspends Operations
```http
POST /api/complementary-tasks
{
  "categoryId": "maintenance-category-uuid",
  "vveId": "VVE-0002",
  "responsibleTeam": "Maintenance Team",
  "startTime": "2026-01-04T14:00:00Z",
  "impactsOperations": true,
  "notes": "Emergency crane repair",
  "createdByUserId": "user@example.com",
  "createdByName": "Jane Smith"
}

Response: 201 Created
{
  "id": "task-uuid",
  "completionStatus": "Ongoing",
  "impactsOperations": true,
  ...
}
```

### Get Task by ID
```http
GET /api/complementary-tasks/{id}

Response: 200 OK
{
  "id": "task-uuid",
  "categoryId": "...",
  "vveId": "VVE-0001",
  ...
}
```

### Query Tasks (with filters)
```http
# Get all tasks for a specific VVE
GET /api/complementary-tasks?vveId=VVE-0001

# Get ongoing tasks
GET /api/complementary-tasks?completionStatus=Ongoing

# Get tasks in date range
GET /api/complementary-tasks?fromDate=2026-01-01&toDate=2026-01-31

# Get tasks for a specific vessel
GET /api/complementary-tasks?vesselIdentifier=IMO9876543

# Get tasks that impact operations
GET /api/complementary-tasks?impactsOperations=true

# Combined filters
GET /api/complementary-tasks?vveId=VVE-0001&completionStatus=Ongoing&impactsOperations=true

Response: 200 OK
[
  { /* task 1 */ },
  { /* task 2 */ },
  ...
]
```

### Get Ongoing Tasks Impacting Operations (Highlighting)
```http
GET /api/complementary-tasks/impacting/ongoing

Response: 200 OK
[
  {
    "id": "task-uuid",
    "categoryId": "maintenance-category",
    "vveId": "VVE-0002",
    "responsibleTeam": "Maintenance Team",
    "startTime": "2026-01-04T14:00:00Z",
    "endTime": null,
    "completionStatus": "Ongoing",
    "impactsOperations": true,
    "notes": "Emergency crane repair"
  }
]
```

### Update Complementary Task
```http
PUT /api/complementary-tasks/{id}
Content-Type: application/json

{
  "endTime": "2026-01-04T16:30:00Z",
  "completionStatus": "Completed",
  "notes": "Crane repair completed successfully"
}

Response: 200 OK (updated task)
```

### Delete Complementary Task
```http
DELETE /api/complementary-tasks/{id}

Response: 204 No Content
```

---

## Validation Rules

### VVE Validation
- **Existence**: Referenced VVE must exist
- **Task time window**: 
  - `startTime` cannot be before `vve.actualArrivalTime`
  - `endTime` cannot be after `vve.actualDepartureTime`

### Category Validation
- **Existence**: Referenced category must exist
- **Active Status**: Category must be active (`isActive: true`)

### Time Window Validation
- **Logical Order**: `endTime` cannot be before `startTime`
- **Auto-Status**: If `endTime` is set and `<= now`, status auto-set to 'Completed'

### Required Fields
- `categoryId`, `vveId`, `responsibleTeam`, `startTime`, `impactsOperations`
- `createdByUserId`, `createdByName`

---

## Frontend UI Design (Proposed)

### Complementary Tasks Management Page

#### Task List View
- **Table columns**:
  - Category name
  - Responsible Team
  - Start Time / End Time
  - Duration (calculated)
  - Status badge (Ongoing: blue, Completed: green, Cancelled: gray)
  - Impact indicator (⚠️ icon for `impactsOperations: true`)
  - VVE reference (vessel identifier)
  - Actions (Edit, Delete)

- **Highlighting**: 
  - **Red/Orange background** for ongoing tasks with `impactsOperations: true`
  - **Pulsing animation** or **⚠️ icon** to draw attention
  - Separate section at top: "Tasks Currently Suspending Operations"

#### Filters Panel
- **VVE/Vessel**: Dropdown or search input
- **Date Range**: Start/End date pickers
- **Status**: Ongoing / Completed / Cancelled / All
- **Impact**: All / Suspending Operations / Running in Parallel
- **Category**: Multi-select dropdown

#### Create/Edit Task Form
- **Category**: Searchable dropdown (only active categories)
- **VVE**: Searchable dropdown (link to vessel visit)
- **Responsible Team**: Text input with autocomplete
- **Start Time**: Datetime picker
- **End Time**: Datetime picker (optional for ongoing tasks)
- **Impacts Operations**: 
  - **Toggle switch** with labels:
    - OFF: "Runs in parallel with cargo operations"
    - ON: "Suspends cargo operations until concluded" (⚠️ warning color)
- **Status**: Dropdown (Ongoing / Completed / Cancelled)
- **Notes**: Textarea

#### Task Details Dialog
- Full task information
- Timeline visualization showing task window within VVE timeline
- Link to associated VVE
- Link to task category
- Audit trail (created by, created at, updated at)

#### Dashboard Widget
- "Currently Impacting Operations" counter
- Quick list of ongoing impacting tasks
- Click to navigate to full task view

---

## Use Cases & Examples

### Use Case 1: Customs Inspection (Parallel)
**Scenario**: Customs team inspects container while cargo operations continue

```json
{
  "categoryId": "customs-inspection-category-id",
  "vveId": "VVE-0001",
  "responsibleTeam": "Customs Team Alpha",
  "startTime": "2026-01-04T10:00:00Z",
  "endTime": "2026-01-04T11:30:00Z",
  "impactsOperations": false,
  "notes": "Routine random container inspection - Container #ABCD1234"
}
```

**Impact**: No effect on cargo operations; inspection runs concurrently.

### Use Case 2: Emergency Crane Maintenance (Suspending)
**Scenario**: Crane breaks down and requires immediate repair

```json
{
  "categoryId": "maintenance-emergency-category-id",
  "vveId": "VVE-0002",
  "responsibleTeam": "Port Maintenance",
  "startTime": "2026-01-04T14:00:00Z",
  "impactsOperations": true,
  "notes": "Crane #3 hydraulic failure - emergency repair in progress"
}
```

**Impact**: All cargo operations using Crane #3 are suspended until repair is complete.

**Highlighting**: This task appears in:
- Main list with red/orange background
- "Currently Impacting Operations" section at top
- Dashboard alert

**Update when completed**:
```http
PUT /api/complementary-tasks/{id}
{
  "endTime": "2026-01-04T16:30:00Z",
  "completionStatus": "Completed",
  "notes": "Crane #3 hydraulic failure - repaired and tested, back in service"
}
```

### Use Case 3: Safety Drill (Suspending)
**Scenario**: Mandatory safety drill requires all operations to halt

```json
{
  "categoryId": "safety-drill-category-id",
  "vveId": "VVE-0003",
  "responsibleTeam": "Safety Team",
  "startTime": "2026-01-04T09:00:00Z",
  "endTime": "2026-01-04T09:30:00Z",
  "impactsOperations": true,
  "notes": "Monthly fire safety drill - all personnel required to participate"
}
```

**Impact**: All cargo operations suspended for 30 minutes during drill.

### Use Case 4: Hull Cleaning (Parallel)
**Scenario**: Vessel hull is cleaned while cargo operations continue

```json
{
  "categoryId": "cleaning-hull-category-id",
  "vveId": "VVE-0004",
  "responsibleTeam": "Marine Services",
  "startTime": "2026-01-04T08:00:00Z",
  "endTime": "2026-01-04T12:00:00Z",
  "impactsOperations": false,
  "notes": "Underwater hull cleaning - divers deployed"
}
```

**Impact**: No effect on cargo loading/unloading on deck.

---

## Correlation with Operational Efficiency

### Metrics Calculation
Tasks can be analyzed to understand operational efficiency:

1. **Total Task Time**: Sum of all task durations for a VVE
2. **Impacting Task Time**: Sum of durations for tasks with `impactsOperations: true`
3. **Operational Downtime**: Time cargo operations were suspended due to tasks
4. **Parallel Task Efficiency**: Tasks completed without impacting cargo operations

### Example Analysis Query
```typescript
// Get all tasks for a VVE
const tasks = await queryTasks({ vveId: 'VVE-0001' });

// Calculate metrics
const totalTaskTime = tasks.reduce((sum, task) => {
  if (task.endTime) {
    return sum + (task.endTime.getTime() - task.startTime.getTime());
  }
  return sum;
}, 0);

const impactingTaskTime = tasks
  .filter(t => t.impactsOperations && t.endTime)
  .reduce((sum, task) => {
    return sum + (task.endTime!.getTime() - task.startTime.getTime());
  }, 0);

const efficiency = {
  totalTaskTimeMinutes: totalTaskTime / 60000,
  impactingTaskTimeMinutes: impactingTaskTime / 60000,
  parallelTaskTimeMinutes: (totalTaskTime - impactingTaskTime) / 60000,
  operationalDowntimePercentage: (impactingTaskTime / totalTaskTime) * 100
};
```

### Dashboard KPIs
- **Average Task Duration** by category
- **% Tasks Impacting Operations** (lower is better)
- **Total Downtime per VVE** caused by complementary tasks
- **Most Frequent Task Categories**
- **Teams with Longest Task Durations**

---

## Database Schema

### MongoDB Collection: `complementarytasks`

```javascript
{
  _id: ObjectId,
  id: "uuid-string",
  categoryId: "category-uuid",
  vveId: "VVE-0001",
  responsibleTeam: "Customs Team",
  startTime: ISODate("2026-01-04T10:00:00Z"),
  endTime: ISODate("2026-01-04T11:30:00Z"),
  completionStatus: "Completed",
  impactsOperations: false,
  notes: "Routine customs inspection",
  createdByUserId: "user@example.com",
  createdByName: "John Doe",
  createdAt: ISODate("2026-01-04T09:45:00Z"),
  updatedAt: ISODate("2026-01-04T11:35:00Z")
}
```

### Indexes
```javascript
// Unique index
{ id: 1 } - unique

// Query optimization indexes
{ categoryId: 1 }
{ vveId: 1 }
{ completionStatus: 1 }
{ startTime: -1 }
{ vveId: 1, completionStatus: 1 } - compound
{ impactsOperations: 1, completionStatus: 1 } - compound for highlighting
```

### Pre-Save Hook
```javascript
// Automatically update updatedAt on save
ComplementaryTaskSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  next();
});
```

---

## Distinction from Incidents

### Complementary Tasks (US 4.1.15)
- **Purpose**: Track **planned/scheduled non-cargo activities**
- **Nature**: Normal port operations (inspections, cleaning, maintenance)
- **Planning**: Can be scheduled in advance
- **Impact**: May or may not suspend cargo operations (by design)
- **Examples**: Customs inspection, hull cleaning, scheduled maintenance
- **Status**: Ongoing / Completed / Cancelled

### Incidents (US 4.1.10)
- **Purpose**: Record **unplanned disruptions/problems**
- **Nature**: Unexpected events requiring intervention
- **Planning**: Cannot be scheduled (reactive)
- **Impact**: Always negative impact on operations
- **Examples**: Equipment failure, weather issues, security alerts
- **Severity**: Minor / Major / Critical

### Key Differences
| Aspect | Complementary Tasks | Incidents |
|--------|---------------------|-----------|
| Planning | Planned/Scheduled | Unplanned/Reactive |
| Impact Flag | `impactsOperations` (yes/no) | Always impacts negatively |
| Severity | N/A | Minor/Major/Critical |
| Categories | Task categories | Incident types |
| Completion | Ongoing/Completed/Cancelled | Reported/Investigated/Resolved |

---

## Related User Stories

- **US 4.1.6**: Create VVE - Creates the VVE that tasks reference
- **US 4.1.7**: List VVEs - Provides VVE context for task filtering
- **US 4.1.9**: Monitor Execution - Tasks affect operational metrics
- **US 4.1.10**: Record Incidents - Complementary domain (planned vs unplanned)
- **US 4.1.11**: Manage Task Categories - Provides category catalog

---

## Technical Notes

### Auto-Status Logic
```typescript
if (endTime) {
  completionStatus = endTime <= new Date() ? 'Completed' : 'Ongoing';
}
```

### Time Window Validation
Ensures logical consistency:
- Start time must be >= VVE arrival
- End time must be <= VVE departure  
- End time must be >= Start time

### Vessel Identifier Filtering
When filtering by `vesselIdentifier`:
1. Query VVEs matching vessel identifier (regex)
2. Extract VVE IDs
3. Filter tasks by those VVE IDs

### Performance Considerations
- Compound indexes for common query patterns
- Sorted by `startTime` descending (most recent first)
- Highlighting query optimized with compound index on `(impactsOperations, completionStatus)`

### Future Enhancements
- **Resource Assignment**: Link tasks to specific resources (cranes, docks)
- **Scheduling Conflicts**: Detect overlapping impacting tasks
- **Cost Tracking**: Add cost/billing information per task
- **Notifications**: Alert operators when impacting task starts
- **Integration**: Link with Operation Plans to show task impact on schedule

