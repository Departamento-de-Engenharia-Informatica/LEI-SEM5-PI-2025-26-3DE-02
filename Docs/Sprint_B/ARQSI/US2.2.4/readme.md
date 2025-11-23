# US 2.2.4 — Register and Update Storage Areas (Sprint B Documentation)

> **Sprint B Architecture Documentation**
> This directory contains the C4+1 architectural views for US 2.2.4, following the monochrome styling pattern established in Sprint B.

## Overview

A **Port Authority Officer** registers and updates **Storage Areas** to ensure that (un)loading and storage operations can be assigned to the correct locations. This user story covers the management of storage areas, including their capacity, type, and location.

### Key Scenarios

1.  **Register Storage Area**: Officer creates a new storage area with unique identifier, type, location, and capacity.
2.  **Update Storage Area**: Officer updates details of an existing storage area, ensuring occupancy does not exceed capacity.
3.  **List Storage Areas**: Officer views a list of existing storage areas.

### Acceptance Criteria

*   Each storage area must have a unique identifier, type (e.g., yard, warehouse), and location within the port.
*   Storage areas must specify maximum capacity (in TEUs) and current occupancy.
*   By default, a storage area serves the entire port (i.e., all docks). However, some storage areas (namely yards) may be constrained to serve only a few docks.
*   Complementary information, such as the distance between docks and storage areas, must be recorded.
*   Updates to storage areas must not allow the current occupancy to exceed maximum capacity.

---

## Architecture Documentation

The system architecture is documented using the **C4+1 model**.

### Level 1 - Context (System Level)

High-level view showing the user interacting with the Port Management System.

**Process View:**

*   [Register Storage Area](level-1/process-view/ssd-create.puml) - User initiates storage area creation.
*   [Update Storage Area](level-1/process-view/ssd-update.puml) - User updates storage area details.
*   [Search/List Storage Areas](level-1/process-view/ssd-search.puml) - User retrieves list of storage areas.

**Participants:** Port Authority Officer, Port Management System, Database

---

### Level 2 - Container (Application Level)

Shows the separation between frontend (SPA), backend (API), and database containers.

**Process View:**

*   [Register Storage Area](level-2/process-view/ssd-create.puml) - SPA → Backend API → Database interaction.
*   [Update Storage Area](level-2/process-view/ssd-update.puml) - Update flow with validation.
*   [Search/List Storage Areas](level-2/process-view/ssd-search.puml) - Retrieval of storage area list.

**Participants:** User, SPA (Single Page App), Backend API, Database

---

### Level 3 - Component (Module Level)

Shows detailed component interactions including React components, services, controllers, and repositories.

**Process View:**

*   [Register Storage Area](level-3/process-view/ssd-create.puml) - Component-level create flow.
*   [Update Storage Area](level-3/process-view/ssd-update.puml) - Component-level update flow.
*   [Search/List Storage Areas](level-3/process-view/ssd-search.puml) - Component-level search flow.

**Participants:** User, View (Component), Frontend Service, Backend Controller, Backend Service, Repository, Database

---

### Level 4 - Code (Implementation & Logical Level)

Detailed views showing the implementation structure and logical components.

**Implementation View:**

*   [Frontend Implementation](level-4/implementation-view/frontend_implementation_view.puml) - Directory structure and key files for the frontend application.

**Logical View:**

*   [Backend Logical View](level-4/logical-view/backend_logical_view.puml) - C4 Container diagram showing the backend components, including Controllers, Services, DTOs, and Repositories.

**Process View:**

*   [Register Storage Area](level-4/process-view/sd-create-storage-area.puml) - Sequence diagram for creating a storage area.
*   [Update Storage Area](level-4/process-view/sd-update-storage-area.puml) - Sequence diagram for updating a storage area.
*   [Search Storage Areas](level-4/process-view/sd-search-storage-areas.puml) - Sequence diagram for searching storage areas.

**Key Implementation Details:**

*   **Frontend**: React components (`StorageAreasPage`, `StorageAreaFormDialog`) and hooks (`useStorageAreaForm`, `useStorageAreaList`) manage the UI and state.
*   **Backend**: `StorageAreaController` handles HTTP requests, delegating business logic to `StorageAreaService`.
*   **Domain**: `StorageArea` aggregate root enforces business rules (e.g., capacity checks).
*   **Persistence**: `StorageAreaRepository` manages data access via Entity Framework Core.
