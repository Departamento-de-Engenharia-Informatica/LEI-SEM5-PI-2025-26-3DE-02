# User Story 2.2.4 — Storage Area Management

## 1. Context

A Port Authority Officer needs to manage storage areas (yards and warehouses) used for container handling, so loading/unloading and storage operations can be correctly assigned to appropriate locations in the port.

This user story covers creating, updating, searching and retrieving storage area definitions, enforcing capacity constraints and dock associations.

### 1.1 List of issues

**Analysis:**

- Define StorageArea aggregate with capacity, occupancy, dock associations and optional distances.
- Enforce capacity constraints at domain level and during updates.
- Validate dock existence for associated docks and distance mappings.

**Design:**

- Provide REST endpoints, DTOs and validation rules.
- Add database constraints where appropriate (e.g., non-nullable fields, max length for Location).

**Implementation:**

- Implement `StorageArea` aggregate, `StorageAreaService` and `StorageAreaRepository`.
- Add EF Core configuration and migrations to persist the model and add any required indexes.

**Test:**

- Unit tests for domain invariants (capacity, occupancy, servesAllDocks logic).
- Integration/API tests for create/update/search endpoints and dock existence validation.

---

## 2. Client Clarifications

- `currentOccupancyTEU` must be validated against `maxCapacityTEU` at create and update time.
- If `servesAllDocks` is false, `associatedDocks` must contain at least one valid dock ID.
- DistanceToDock is optional and should only include known dock IDs.

---

## 3. Requirements

**As a** Port Authority Officer  
**I want** to register and update Storage Areas  
**So that** loading/unloading and storage operations can be correctly assigned to appropriate locations in the port.

### Acceptance Criteria

- StorageArea records must include: type, location, MaxCapacityTEU, CurrentOccupancyTEU, ServesAllDocks, AssociatedDocks (if applicable), and optional DistanceToDock map.
- CurrentOccupancyTEU must never exceed MaxCapacityTEU.
- When ServesAllDocks = false, at least one associated dock must be present.
- Storage areas must be searchable by location and/or type.

---

## 4. Analysis

### 4.1 Domain Model

**Entities:**

- `StorageArea` (Aggregate Root) — holds capacity and associations.

**Value objects / Types:**

- `StorageAreaType` — enum {YARD, WAREHOUSE}
- `DistanceToDock` map — dockId => distance (meters)

**Services:**

- `StorageAreaService` — validates dock associations and orchestrates persistence.

**Repositories:**

- `IStorageAreaRepository` and `StorageAreaRepository` (EF Core).

---

## 5. Design

### 5.1 Realization

Controller (WebApi) → StorageAreaService (Application) → StorageAreaRepository (Infrastructure) → StorageArea aggregate (Domain) → ApplicationDbContext

### 5.2 C4+1 Model Documentation

#### Level 1 - Context

![Logical view](level-1/logical-view/svg/components-Level_1___Logical_View_for_Port_Management_System_US2_2_4.svg)

![Scenario view](level-1/scenario-view/svg/use-case-Level_1___Scenario_View_for_Port_Management_System_US2_2_4.png)

Process views:

- ![Create](level-1/process-view/svg/ssd-create-Level_1___Process_View__Register_Storage_Area__US2_2_4_.png)
- ![Update](level-1/process-view/svg/ssd-update-Level_1___Process_View__Update_Storage_Area__US2_2_4_.svg)
- ![Search](level-1/process-view/svg/ssd-search-Level_1___Process_View__Search_Storage_Areas__US2_2_4_.svg)

#### Level 2 - Container

![Logical view](level-2/logical-view/svg/components-Level_2___Logical_View__Port_Management_System_Architecture__US2_2_4_.svg)

![Implementation view](level-2/implementation-view/svg/packages-Level_2___Implementation_View__Package_Structure__US2_2_4_.svg)

#### Level 3 - Component

![Logical view](level-3/logical-view/svg/components-Level_3___Logical_View__Storage_Area_Component_Architecture__US2_2_4_.svg)

![Implementation view](level-3/implementation-view/svg/packages-Level_3___Implementation_View__Packages___Storage_Area__US2_2_4_.svg)

#### Level 4 - Code

![Logical/code view](level-4/logical-view/svg/US2_2_4_Level4_DetailedComponents-Level_4___Logical_View__Detailed_Components___Storage_Area_Management_Module__US2_2_4_.svg)

---

## 6. API

- GET  /api/storage-areas?location={loc}&type={type} — List / search storage areas
- GET  /api/storage-areas/{id}                         — Get storage area by id
- POST /api/storage-areas                              — Create a storage area
- PUT  /api/storage-areas/{id}                         — Update an existing storage area

---

## 7. Data Model (detailed)

StorageArea
- Id: Guid — unique identifier
- Type: StorageAreaType (enum) — YARD | WAREHOUSE
- Location: string — required, max 200 chars
- MaxCapacityTEU: int — required, > 0
- CurrentOccupancyTEU: int — >= 0 and <= MaxCapacityTEU
- ServesAllDocks: bool — default true
- AssociatedDocks: List<int> — required when ServesAllDocks = false
- DistanceToDock: Dictionary<int,double> — optional (dockId -> meters)

## 8. Validation Rules

- All required fields must be supplied on create/update.
- Location must not be empty or whitespace.
- MaxCapacityTEU must be > 0.
- CurrentOccupancyTEU must be >= 0 and <= MaxCapacityTEU.
- If ServesAllDocks = false then AssociatedDocks must contain at least one dock ID and each referenced dock ID must exist in the system.
- DistanceToDock values must be positive.

---

## 9. Examples

Create request

```json
POST /api/storage-areas
{
  "type": "YARD",
  "location": "North Yard A",
  "maxCapacityTEU": 5000,
  "currentOccupancyTEU": 1200,
  "servesAllDocks": false,
  "associatedDocks": [1, 2, 3],
  "distanceToDock": { "1": 150.5, "2": 200.0, "3": 180.75 }
}
```

Create response

```http
201 Created
Location: /api/storage-areas/{guid}
{
  "id": "3fa85f64-5717-4562-b3fc-2c963f66afa6",
  "type": "YARD",
  "location": "North Yard A",
  "maxCapacityTEU": 5000,
  "currentOccupancyTEU": 1200,
  "servesAllDocks": false,
  "associatedDocks": [1,2,3],
  "distanceToDock": { "1": 150.5, "2": 200.0, "3": 180.75 }
}
```

Update request

```json
PUT /api/storage-areas/3fa85f64-5717-4562-b3fc-2c963f66afa6
{
  "type": "YARD",
  "location": "North Yard A - Extended",
  "maxCapacityTEU": 6000,
  "currentOccupancyTEU": 1200,
  "servesAllDocks": false,
  "associatedDocks": [1,2,3,4],
  "distanceToDock": { "1": 150.5, "2": 200.0, "3": 180.75, "4": 220.0 }
}
```

Update response

```http
200 OK
{
  "message": "Storage area updated successfully"
}
```

---

## 10. Technical Implementation (notes)

- Backend: ASP.NET Core Web API (project uses .NET 6+)
- Persistence: EF Core with Repository + UnitOfWork
- Domain: StorageArea aggregate root encapsulates capacity validation and occupancy updates
- Application: StorageAreaService validates dock existence and coordinates transactions
- Infrastructure: StorageAreaRepository and EF Core configurations

## 11. Module structure

Backend/
- Domain/StorageArea/ — StorageArea aggregate, enums, repository interfaces
- Application/StorageArea/ — StorageAreaService, DTOs
- Infrastructure/StorageArea/ — StorageAreaRepository, EF Core configuration
- WebApi/Controllers/ — StorageAreaController

## 12. Business rules

- Capacity constraints must be enforced in the domain: CurrentOccupancyTEU <= MaxCapacityTEU and CurrentOccupancyTEU >= 0.
- When decreasing MaxCapacityTEU, validate CurrentOccupancyTEU <= new MaxCapacityTEU or reject.
- When ServesAllDocks = false, ensure all AssociatedDocks reference valid dock IDs.

## 13. Notes

