# US 4.1.14 — Manage Complementary Task Categories (Sprint C Documentation)

> **Sprint C Architecture Documentation**
> This directory contains the C4+1 architectural views for US 4.1.14, following the same monochrome styling pattern used in Sprint C.

## Overview

A **Port Operations Supervisor** manages the catalog of **Complementary Task Categories** so that non-cargo-related activities are consistently classified and can be properly recorded during vessel visits.

The **OEM module** (Node.js API) provides full **CRUD operations** for categories. The SPA allows users to **view**, **search**, and **manage** categories efficiently with a dedicated management page.

### Key Scenarios

1. **View Categories**: Supervisor opens categories page; sees list with code, name, description, duration.
2. **Search**: Supervisor searches by name or code to find specific categories.
3. **Create**: Supervisor adds new category with unique code (e.g., CTC001), name, description, optional duration.
4. **Update**: Supervisor modifies category details.
5. **Delete**: Supervisor removes obsolete categories.

### Acceptance Criteria Coverage (as implemented)

* **CRUD operations** available via REST API (`/api/complementary-task-categories`).
* **SPA** allows viewing, searching, and managing categories.
* Each category includes: **unique code** (e.g., CTC001), **name**, **description**.
* Optional: **default duration** or **expected impact** (e.g., "typically 1h delay").

---

## Architecture Documentation (C4+1)

### Level 1 - Context (System Level)

**Process View:**
* [Manage Categories](level-1/process-view/ssd-manage-categories.puml)

### Level 2 - Container (Application Level)

**Process View:**
* [Manage Categories](level-2/process-view/ssd-manage-categories.puml)

### Level 3 - Component (Module Level)

**Process View:**
* [Manage Categories](level-3/process-view/ssd-manage-categories.puml)

### Level 4 - Code (Implementation & Logical Level)

**Implementation View:**
* [Frontend Implementation](level-4/implementation-view/frontend_implementation_view.puml)

**Logical View:**
* [Backend Logical View](level-4/logical-view/backend_logical_view.puml)

**Process View:**
* [Manage Categories](level-4/process-view/sd-manage-categories.puml)

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/complementary-task-categories` | List all categories |
| GET | `/api/complementary-task-categories/:id` | Get category by ID |
| POST | `/api/complementary-task-categories` | Create new category |
| PUT | `/api/complementary-task-categories/:id` | Update category |
| DELETE | `/api/complementary-task-categories/:id` | Delete category |

**Example Category:**
```json
{
  "id": "ctc-uuid-001",
  "code": "CTC001",
  "name": "Security Check",
  "description": "Onboard security inspection before departure",
  "defaultDuration": 60,
  "expectedImpact": "Minor delay (1h)",
  "createdAt": "2026-01-15T10:00:00Z"
}
```

---

## Category Examples

| Code | Name | Category | Duration |
|------|------|----------|----------|
| CTC001 | Onboard Security Check | Safety and Security | 60 min |
| CTC002 | Customs Inspection | Safety and Security | 90 min |
| CTC003 | Hull Repair | Maintenance | 240 min |
| CTC004 | Equipment Calibration | Maintenance | 120 min |
| CTC005 | Deck Cleaning | Cleaning | 45 min |
| CTC006 | Waste Removal | Cleaning | 30 min |

---

## Data Model

```typescript
interface ComplementaryTaskCategory {
  id: string;              // Auto-generated UUID
  code: string;            // Unique code (e.g., CTC001)
  name: string;            // Display name
  description: string;     // Task type context
  defaultDuration?: number; // In minutes
  expectedImpact?: string; // e.g., "Minor delay"
  createdAt: Date;
  updatedAt: Date;
}
```

---

## Related User Stories

- **US 4.1.9**: Record Complementary Tasks - Uses these categories when recording tasks
- **US 4.1.7**: Create VVE - Complementary tasks associated with vessel visits

---

## Technical Notes

- **Unique Code**: Code must be unique across all categories
- **Search**: Client-side filtering by name or code for fast response
- **Validation**: Name and code are required fields
- **Sort**: Categories sorted by code ascending by default
