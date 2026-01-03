# User Story 4.1.15 - Complementary Tasks Implementation

## Overview
This user story implements the functionality to record and manage Complementary Tasks performed during vessel visits, allowing logistics operators to track non-cargo activities (e.g., inspections, cleaning, maintenance) and correlate them with operational efficiency.

## Implementation Summary

### Backend (Oem.Node)

#### 1. Model Layer
- **File**: `Oem.Node/src/models/ComplementaryTask.ts`
- **Features**:
  - ComplementaryTask schema with all required fields
  - Task completion status: Ongoing, Completed, Cancelled
  - Impact flag: indicates if task suspends cargo operations or runs in parallel
  - Indexes for efficient filtering by status, VVE, and impact
  - Auto-update timestamp on save

#### 2. Service Layer
- **File**: `Oem.Node/src/services/complementaryTaskService.ts`
- **Features**:
  - CRUD operations (create, update, delete, getById, query)
  - Validation of VVE and category references
  - Date validation (start/end times within VVE timeframe)
  - Special query for ongoing impacting tasks
  - Auto-status determination based on end time

#### 3. Controller Layer
- **File**: `Oem.Node/src/controllers/complementaryTaskController.ts`
- **Endpoints**:
  - `POST /api/complementary-tasks` - Create new task
  - `GET /api/complementary-tasks` - Query tasks with filters
  - `GET /api/complementary-tasks/:id` - Get single task
  - `PUT /api/complementary-tasks/:id` - Update task
  - `DELETE /api/complementary-tasks/:id` - Delete task
  - `GET /api/complementary-tasks/impacting/ongoing` - Get ongoing impacting tasks

#### 4. Routes
- **File**: `Oem.Node/src/routes/complementaryTasks.ts`
- Routes registered in `app.ts` at `/api/complementary-tasks`

### Frontend (React)

#### 1. Domain Layer
- **Entity**: `frontend/src/domain/complementary-task/entities/ComplementaryTask.ts`
  - Type definitions for ComplementaryTask
  - Status labels and color mappings
  - Create/Update data interfaces
  - Filter interfaces

- **Repository Interface**: `frontend/src/domain/complementary-task/repositories/IComplementaryTaskRepository.ts`
  - CRUD operation contracts
  - Query and filtering methods

#### 2. Infrastructure Layer
- **API Repository**: `frontend/src/infrastructure/complementary-task/api/ComplementaryTaskApiRepository.ts`
  - Axios-based HTTP client implementation
  - Date serialization/deserialization
  - Filter parameter mapping

- **DI Container**: `frontend/src/infrastructure/complementary-task/di/complementaryTaskContainer.ts`
  - Singleton pattern for repository injection

#### 3. Presentation Layer

##### Hooks
- **File**: `frontend/src/presentation/hooks/complementary-task/useComplementaryTasks.ts`
- **Hooks**:
  - `useComplementaryTasks(filters)` - List tasks with filters
  - `useComplementaryTask(id)` - Get single task
  - `useCreateComplementaryTask()` - Create mutation
  - `useUpdateComplementaryTask()` - Update mutation
  - `useDeleteComplementaryTask()` - Delete mutation
  - `useOngoingImpactingTasks()` - Real-time impacting tasks (30s polling)

##### Components
- **Dialog**: `frontend/src/presentation/components/complementary-task/ComplementaryTaskDialog.tsx`
  - Create/Edit form with all fields
  - Category selection dropdown
  - VVE ID input (can be pre-filled)
  - Datetime pickers for start/end times
  - Impact toggle switch
  - Status selection (edit mode only)
  - Validation (dates, required fields)

- **Page**: `frontend/src/presentation/pages/complementary-task/ComplementaryTasksPage.tsx`
  - Alert banner for ongoing impacting tasks
  - Advanced filtering:
    - VVE ID search
    - Vessel identifier search
    - Status filter
    - Impact filter (impacting/parallel)
    - Date range filter
  - Data table with:
    - VVE ID
    - Category
    - Responsible team
    - Start/end times
    - Duration calculation
    - Impact badge
    - Status badge
    - Edit/Delete actions
  - Visual highlighting of impacting tasks (orange background)

#### 4. Routing & Navigation
- **Route**: `/operator/complementary-tasks`
- **Roles**: Administrator, LogisticsOperator
- **Menu Item**: Added to side navigation with ClipboardType icon
- **Label Key**: `menu.complementaryTasks`

#### 5. Module Export
- **File**: `frontend/src/modules/complementary-task/index.ts`
- Exports all hooks, entities, and components

## Acceptance Criteria Coverage

✅ **Task can run in parallel or suspend operations**
- `impactsOperations` boolean field
- Visual badge showing "Suspends" vs "Parallel"
- Highlighting of impacting tasks

✅ **CRUD operations via REST API**
- All CRUD endpoints implemented
- Full service layer with validation
- Proper error handling

✅ **SPA provides form, filtering, and listing**
- Create/Edit dialog with all fields
- Comprehensive filtering (VVE, vessel, status, impact, date range)
- Data table with sorting and actions

✅ **Highlighting ongoing impacting tasks**
- Alert banner at top of page
- Orange background row highlighting
- Real-time updates via polling

✅ **Required fields included**
- ✓ Unique generated ID (UUID)
- ✓ Reference to Category (categoryId)
- ✓ Responsible team/service
- ✓ Start and end timestamps (time window)
- ✓ Completion status (Ongoing, Completed, Cancelled)
- ✓ VVE reference (vveId)
- ✓ Impact flag (impactsOperations)
- ✓ Additional notes field
- ✓ Audit fields (createdBy, timestamps)

## Database Schema

```typescript
{
    id: string;                          // UUID
    categoryId: string;                  // FK to ComplementaryTaskCategory
    vveId: string;                       // FK to VesselVisitExecution
    responsibleTeam: string;             // Team name/service
    startTime: Date;                     // Task start
    endTime?: Date;                      // Task end (optional)
    completionStatus: TaskCompletionStatus;  // Ongoing|Completed|Cancelled
    impactsOperations: boolean;          // Suspends cargo ops?
    notes?: string;                      // Additional comments
    createdByUserId: string;             // Audit
    createdByName: string;               // Audit
    createdAt: Date;                     // Audit
    updatedAt: Date;                     // Audit
}
```

## API Endpoints

### Create Task
```
POST /api/complementary-tasks
Body: {
    categoryId, vveId, responsibleTeam, startTime,
    endTime?, impactsOperations, notes?,
    createdByUserId, createdByName
}
Response: ComplementaryTask (201)
```

### Query Tasks
```
GET /api/complementary-tasks?vveId=&completionStatus=&fromDate=&toDate=&impactsOperations=&vesselIdentifier=
Response: ComplementaryTask[] (200)
```

### Get Task
```
GET /api/complementary-tasks/:id
Response: ComplementaryTask (200)
```

### Update Task
```
PUT /api/complementary-tasks/:id
Body: {
    responsibleTeam?, startTime?, endTime?,
    completionStatus?, impactsOperations?, notes?
}
Response: ComplementaryTask (200)
```

### Delete Task
```
DELETE /api/complementary-tasks/:id
Response: 204
```

### Get Ongoing Impacting Tasks
```
GET /api/complementary-tasks/impacting/ongoing
Response: ComplementaryTask[] (200)
```

## Validation Rules

1. **VVE must exist** - Validates against VesselVisitExecution collection
2. **Category must exist and be active** - Validates against ComplementaryTaskCategory
3. **End time after start time** - Prevents invalid time windows
4. **Task times within VVE timeframe** - Start >= VVE arrival, End <= VVE departure
5. **Required fields** - All mandatory fields validated on create
6. **Auto-status** - Status auto-set to Completed if endTime is past

## User Interface Features

1. **Alert System** - Prominent warning when tasks are impacting operations
2. **Smart Filtering** - Multiple filter combinations for precise searches
3. **Visual Indicators**:
   - Orange rows for impacting ongoing tasks
   - Color-coded status badges (blue/green/gray)
   - Impact badges with warning icon
4. **Duration Display** - Automatic calculation and formatting (Xh Ym)
5. **Real-time Updates** - 30-second polling for impacting tasks
6. **Form Validation** - Client-side and server-side validation
7. **Toast Notifications** - Success/error feedback for all operations

## Testing Recommendations

1. **Backend**:
   - Test CRUD operations
   - Test validation (invalid VVE, invalid dates, etc.)
   - Test filtering combinations
   - Test ongoing impacting tasks query

2. **Frontend**:
   - Test form submission (create/edit)
   - Test all filter combinations
   - Test error handling
   - Test visual highlighting
   - Test real-time polling

3. **Integration**:
   - Test complete workflow (create task → edit → complete → delete)
   - Test with multiple VVEs
   - Test concurrent impacting tasks
   - Test date range edge cases

## Files Created/Modified

### Backend
- ✅ `Oem.Node/src/models/ComplementaryTask.ts` (NEW)
- ✅ `Oem.Node/src/services/complementaryTaskService.ts` (NEW)
- ✅ `Oem.Node/src/controllers/complementaryTaskController.ts` (NEW)
- ✅ `Oem.Node/src/routes/complementaryTasks.ts` (NEW)
- ✅ `Oem.Node/src/app.ts` (MODIFIED - added route)

### Frontend
- ✅ `frontend/src/domain/complementary-task/entities/ComplementaryTask.ts` (NEW)
- ✅ `frontend/src/domain/complementary-task/repositories/IComplementaryTaskRepository.ts` (NEW)
- ✅ `frontend/src/infrastructure/complementary-task/api/ComplementaryTaskApiRepository.ts` (NEW)
- ✅ `frontend/src/infrastructure/complementary-task/di/complementaryTaskContainer.ts` (NEW)
- ✅ `frontend/src/presentation/hooks/complementary-task/useComplementaryTasks.ts` (NEW)
- ✅ `frontend/src/presentation/components/complementary-task/ComplementaryTaskDialog.tsx` (NEW)
- ✅ `frontend/src/presentation/pages/complementary-task/ComplementaryTasksPage.tsx` (NEW)
- ✅ `frontend/src/modules/complementary-task/index.ts` (NEW)
- ✅ `frontend/src/routes.tsx` (MODIFIED - added route)
- ✅ `frontend/src/config/menu.tsx` (MODIFIED - added menu item)

## Next Steps

1. **Test the implementation**:
   - Start both backend and frontend servers
   - Create some ComplementaryTaskCategories first (prerequisite)
   - Create VesselVisitExecutions (prerequisite)
   - Test creating tasks
   - Test all filters
   - Verify impacting task highlighting

2. **Add translations** (optional):
   - Add translation keys for `complementaryTask.*` in i18n files

3. **Documentation**:
   - Update API documentation
   - Add user guide for logistics operators

4. **Future Enhancements** (optional):
   - Task scheduling/planning
   - Task templates
   - Task history/analytics
   - Email notifications for impacting tasks
   - Integration with scheduling system

## Known Issues Fixed

✅ **Duplicate Index Warning** - Removed inline `index: true` from `completionStatus` field in schema definition since we already declare compound indexes using `schema.index()`. This eliminates the Mongoose warning about duplicate indexes.

## UI Improvements

✅ **Menu Label** - Added proper i18n translations for the menu item:
  - English: "Complementary Tasks"
  - Portuguese: "Tarefas Complementares"
  - Prevents showing raw translation key `menu.complementaryTasks`

✅ **Filter Layout** - Reorganized filter boxes for better usability:
  - Changed from 5-column grid to 6-column grid
  - Date range fields (From/To) now have individual columns instead of being cramped in a single column
  - Better spacing and visual balance across all filters
  - Layout: VVE ID | Vessel | Status | Impact | From Date | To Date

