# US 4.1.12 — Manage Incident Types Catalog (Sprint C Documentation)
- Can be extended with depth validation if needed
- Recommended max depth: 3 levels for usability
- No enforced depth limit in current implementation
### Hierarchy Depth

- Code/ID unique indexes prevent duplicates
- Parent lookup index for hierarchy traversal
- Text search index for name/description
- MongoDB indexes optimize common queries
### Performance Considerations

- Can be extended to track deactivation reason/date
- Preserves referential integrity with existing incidents
- `isActive` flag allows soft deletion
### Soft Delete Option

- Updates only allow changes to name, description, severity, parent, isActive
- Ensures historical records remain consistent
- Code is set at creation and never changed
### Immutable Code

- Codes (T-INC###) provide human-readable sequential numbering
- Uses UUIDs for globally unique identifiers
### UUID vs Auto-Increment

## Technical Notes

---

- **US 4.1.13**: List/Filter Incidents - Uses incident type filters
- **US 4.1.11**: Manage Complementary Task Categories - Parallel catalog for tasks (distinct domain)
- **US 4.1.10**: Record Incidents - Uses incident types for classification

## Related User Stories

---

| Impact | Operational disruption | Operational enhancement |
| Code Pattern | T-INC### | T-CAT### |
| Severity | Yes (Minor/Major/Critical) | No (Priority instead) |
| Hierarchy | Parent-child | Categories only |
| Trigger | Unplanned events | Planned activities |
|--------|----------------|-----------------|
| Aspect | Incident Types | Task Categories |
### Key Differences

- **Used in**: Task scheduling and resource allocation
- **Priority**: Low / Medium / High
- **Examples**: Customs Inspection, Maintenance, Cleaning
- **Nature**: Proactive - supplementary work
- **Purpose**: Classify additional **planned activities**
### Complementary Task Categories (Separate US)

- **Used in**: Incident reporting and tracking
- **Severity**: Minor / Major / Critical
- **Examples**: Fog, Crane Malfunction, Security Alert
- **Nature**: Reactive - something went wrong
- **Purpose**: Classify operational **disruptions** and **problems**
### Incident Types (US 4.1.12)

## Distinction from Complementary Tasks

---

```
{ name: "text", description: "text" } - text search
{ isActive: 1 }
{ parentId: 1 }
// Query optimization indexes

{ code: 1 } - unique
{ id: 1 } - unique
// Unique indexes
```javascript
### Indexes

```
}
  updatedAt: ISODate("2026-01-04T10:00:00Z")
  createdAt: ISODate("2026-01-04T10:00:00Z"),
  isActive: true,
  parentId: null, // or "parent-uuid"
  severity: "Major",
  description: "Weather-related incidents...",
  name: "Environmental Conditions",
  code: "T-INC001",
  id: "uuid-string",
  _id: ObjectId,
{
```javascript

### MongoDB Collection: `incidenttypes`

## Database Schema

---

- **Delete protection message** if children exist
- **Circular reference error** with explanation
- **Duplicate name warning**
- **Real-time code format validation**
#### Validation Feedback

- **"Add Child" button**: Quick action to create subtype
- **Children count badge**: Shows number of direct children
- **Breadcrumb trail**: Show path from root to selected type
#### Hierarchy Visualization

- **Active toggle**: Checkbox
- **Parent selector**: Searchable tree dropdown (excludes current type and descendants)
- **Severity selector**: Dropdown
- **Description field**: Textarea
- **Name field**: Text input (unique validation)
- **Code field**: Auto-generated or manual entry (validated)
#### Create/Edit Dialog

- **Parent filter**: Show only root types / Show all
- **Status filter**: Active / Inactive / All
- **Severity filter**: Dropdown (All / Minor / Major / Critical)
- **Search box**: Text search across name/description/code
#### Filters Panel

- **Context menu**: Edit, Add Child, Delete, View Children
- **Drag-and-drop** to reassign parents (with validation)
- **Active/Inactive indicators**
- **Color-coded severity badges** (Minor: blue, Major: orange, Critical: red)
- **Expandable/Collapsible nodes** showing hierarchy
#### Tree View Component

### Incident Types Management Page

## Frontend UI Design (Proposed)

---

```
Result: Rejected (A → C → B → A forms cycle)
Attempt: Set A.parentId = C
A → B → C
```
#### ❌ Circular Reference Attempt

```
      └─ D (parent: C)
  └─ C (parent: A)
  ├─ B (parent: A)
A (root)
```
#### ✅ Valid Hierarchy

### Example Scenarios

4. If reach root (parentId = null) → **Valid** → Allow update
3. If `typeId` appears in chain → **Circular reference detected** → Reject update
2. Traverse upward through parent chain
1. Start with new `parentId`

When updating `parentId`:
### Algorithm

## Circular Reference Prevention

---

- Constraint ensures data integrity of hierarchy
- **No Children**: Cannot delete if type has child types
### Delete Validation

- **Enum**: Must be one of: `Minor`, `Major`, `Critical`
### Severity Validation

  - Algorithm: Traverse parent chain upward, checking if `typeId` appears
- **Circular Reference**: System prevents creating circular hierarchies
- **Existence**: Parent type must exist if specified
### Parent Validation

- **Trimmed**: Leading/trailing whitespace automatically removed
- **Required**: Cannot be empty or whitespace
### Description Validation

- **Trimmed**: Leading/trailing whitespace automatically removed
- **Uniqueness**: No two types can have the same name
- **Required**: Cannot be empty or whitespace
### Name Validation

- **Immutable**: Code cannot be changed after creation (not in update payload)
- **Uniqueness**: No two types can have the same code
- **Pattern**: Must match `/^T-INC\d{3}$/` (e.g., T-INC001, T-INC999)
### Code Validation

## Validation Rules

---

```
Response: 200 OK (incident type)

GET /api/incident-types/code/T-INC001
```http
### Get by Code

```
- 404 Not Found: Incident type not found
- 400 Bad Request: Cannot delete incident type with children
Error Cases:

Response: 204 No Content

DELETE /api/incident-types/{id}
```http
### Delete Incident Type

```
- 404 Not Found: Incident type not found
- 400 Bad Request: Name already exists
- 400 Bad Request: Parent not found
- 400 Bad Request: Circular reference detected
Error Cases:

Response: 200 OK (updated type)

}
  "isActive": false
  "parentId": "new-parent-uuid",
  "severity": "Critical",
  "name": "Updated Name",
{

Content-Type: application/json
PUT /api/incident-types/{id}
```http
### Update Incident Type

```
]
  { /* direct children only */ }
[
Response: 200 OK

GET /api/incident-types/{id}/children
```http
### Get Children of Type

```
# Client builds tree structure from parentId references
]
  { /* all types in flat array */ }
[
Response: 200 OK

GET /api/incident-types/hierarchy
```http
### Get Hierarchy (All Types)

```
]
  }
    "updatedAt": "..."
    "createdAt": "...",
    "isActive": true,
    "parentId": "parent-uuid",
    "severity": "Major",
    "description": "Low visibility conditions due to fog",
    "name": "Fog",
    "code": "T-INC002",
    "id": "uuid",
  {
[
Response: 200 OK

GET /api/incident-types?search=fog
# Search by text

GET /api/incident-types?isActive=true
# Filter by active status

GET /api/incident-types?severity=Critical
# Filter by severity

GET /api/incident-types?parentId=uuid-here
# Get children of specific type

GET /api/incident-types?parentId=null
# Get root types only (no parent)

GET /api/incident-types
# Get all types
```http
### List Incident Types (with filters)

```
}
  "code": "T-INC010"
{
Response: 200 OK

GET /api/incident-types/next-code
```http
### Get Next Available Code

```
Response: 201 Created (includes parentId)

}
  "parentId": "parent-uuid-here"
  "severity": "Major",
  "description": "Low visibility conditions due to fog",
  "name": "Fog",
  "code": "T-INC002",
{

Content-Type: application/json
POST /api/incident-types
```http
### Create Child Type (Subtype)

```
}
  "updatedAt": "2026-01-04T10:00:00Z"
  "createdAt": "2026-01-04T10:00:00Z",
  "isActive": true,
  "parentId": null,
  "severity": "Major",
  "description": "Weather-related incidents affecting port operations",
  "name": "Environmental Conditions",
  "code": "T-INC001",
  "id": "uuid-here",
{
Response: 201 Created

}
  "severity": "Major"
  "description": "Weather-related incidents affecting port operations",
  "name": "Environmental Conditions",
  "code": "T-INC001",
{

Content-Type: application/json
POST /api/incident-types
```http
### Create Incident Type

## API Specification

---

```
  └─ Security Alert (T-INC009) - Critical
Safety/Security Events (T-INC008) - Critical

  └─ Power Outage (T-INC007) - Critical
  ├─ Crane Malfunction (T-INC006) - Critical
Operational Failures (T-INC005) - Critical

  └─ Heavy Rain (T-INC004) - Minor
  ├─ Strong Winds (T-INC003) - Major
  ├─ Fog (T-INC002) - Major
Environmental Conditions (T-INC001) - Major
```
### Hierarchical Structure Example

- **Critical**: High-impact incidents causing severe operational disruptions
- **Major**: Moderate-impact incidents requiring immediate attention
- **Minor**: Low-impact incidents that don't significantly disrupt operations
### Severity Levels

| `updatedAt` | Date | Yes | Last update timestamp |
| `createdAt` | Date | Yes | Creation timestamp |
| `isActive` | boolean | Yes | Active/inactive flag (default: true) |
| `parentId` | string (UUID) | No | Reference to parent incident type for hierarchy |
| `severity` | enum | Yes | Minor / Major / Critical |
| `description` | string | Yes | Detailed description of the incident type |
| `name` | string | Yes | Unique name (e.g., "Fog", "Crane Malfunction") |
| `code` | string | Yes | Unique code (T-INC###) |
| `id` | string (UUID) | Yes | Unique identifier |
|-------|------|----------|-------------|
| Field | Type | Required | Description |
### Core Fields

## Incident Type Data Model

---

* **Search**: `GET /api/incident-types?search={term}` searches across name, description, code.
* **Parent Filtering**: `GET /api/incident-types?parentId={id}` returns direct children.
* **Hierarchy Endpoint**: `GET /api/incident-types/hierarchy` returns all types (client builds tree).
* **Delete Protection**: Cannot delete types with children; requires reassignment or deletion of children first.
* **Circular Reference Prevention**: Algorithm traverses parent chain to detect cycles before update.
* **Name Uniqueness**: Enforced at database level and service layer.
* **Code Validation**: Regex pattern `/^T-INC\d{3}$/` enforces format.
* **Unique Code Generation**: `GET /api/incident-types/next-code` returns next available code (e.g., T-INC001, T-INC002, ...).

**Key Implementation Details (matching code):**

* [Create Incident Type with Validation](level-4/process-view/sd-manage-incident-types.puml)

**Process View:**

* [Backend Logical View](level-4/logical-view/backend_logical_view.puml)

**Logical View:**

* [Frontend Implementation](level-4/implementation-view/frontend_implementation_view.puml)

**Implementation View:**

### Level 4 - Code (Implementation & Logical Level)

---

* [Manage Incident Types Catalog](level-3/process-view/ssd-manage-incident-types.puml)

**Process View:**

Shows component-level interactions for CRUD operations and hierarchy management.

### Level 3 - Component (Module Level)

---

* [Manage Incident Types Catalog](level-2/process-view/ssd-manage-incident-types.puml)

**Process View:**

Shows the main containers involved: React SPA, OEM Node.js API (MongoDB).

### Level 2 - Container (Application Level)

---

* [Manage Incident Types Catalog](level-1/process-view/ssd-manage-incident-types.puml)

**Process View:**

High-level view of the Port Authority Officer managing incident types.

### Level 1 - Context (System Level)

## Architecture Documentation (C4+1)

---

  * `parentId`: Optional reference to parent type for hierarchy
  * `severity`: Classification (Minor / Major / Critical)
  * `description`: Detailed description
  * `name`: Unique name (e.g., "Equipment Failure")
  * `code`: Unique code following pattern `T-INC###` (e.g., T-INC001)
* **Required fields** for each Incident Type:
* **SPA interface** (proposed) for intuitive hierarchy management with tree view, filtering, and drag-drop.
  * `DELETE /api/incident-types/:id` - Delete (with children check)
  * `PUT /api/incident-types/:id` - Update
  * `GET /api/incident-types/:id` - Get by ID
  * `GET /api/incident-types` - List with filters
  * `POST /api/incident-types` - Create
* **Full CRUD operations** available via REST API:
* **Hierarchical structuring** via `parentId` field, allowing grouping and filtering by parent type.

### Acceptance Criteria Coverage (as implemented)

5. **Filter by Parent**: Officer lists all subtypes of a specific parent type (e.g., all types under "Environmental Conditions").
4. **View Hierarchy**: Officer visualizes the complete incident type hierarchy.
3. **Delete Incident Type**: Officer removes incident types (blocked if children exist).
2. **Update Incident Type**: Officer modifies existing incident type properties, including reassigning parent (with circular reference detection).
1. **Create Incident Type**: Officer defines a new incident type with code, name, description, severity, and optional parent.

### Key Scenarios

In the implemented architecture, the **OEM module** (Node.js API) provides a complete REST API for CRUD operations on Incident Types with support for **hierarchical structuring** (parent-child relationships). The system enforces data integrity through validation, prevents circular references, and supports filtering by parent type.

A **Port Authority Officer** manages the catalog of **Incident Types** to ensure that the classification of operational disruptions remains standardized, hierarchical, and clearly distinct from complementary tasks.

## Overview

> This directory contains the C4+1 architectural views for US 4.1.12, following the same monochrome styling pattern used in Sprint B (US2.2.11) and Sprint C (US4.1.2, US4.1.3, US4.1.8).
> **Sprint C Architecture Documentation**


