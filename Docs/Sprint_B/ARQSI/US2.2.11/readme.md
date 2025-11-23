# US 2.2.11 — Register and Manage Operating Staff Members (Sprint B Documentation)

> **Sprint B Architecture Documentation**
> This directory contains the C4+1 architectural views for US 2.2.11, following the monochrome styling pattern established in Sprint B.

## Overview

A **Logistics Operator** registers and manages **Operating Staff Members** (create, update, deactivate) to accurately reflect staff availability and ensure only qualified personnel are assigned to resources.

### Key Scenarios

1.  **Register Staff Member**: Operator creates a new staff member with ID, name, contact details, qualifications, and operational window.
2.  **Update Staff Member**: Operator updates staff member details.
3.  **Deactivate Staff Member**: Operator marks a staff member as unavailable/inactive without deleting data.
4.  **Activate Staff Member**: Operator reactivates a staff member.
5.  **List/Search Staff Members**: Operator searches and filters staff members by ID, name, status, and qualifications.

### Acceptance Criteria

*   Each staff member must have a unique mecanographic number (ID), short name, contact details (email, phone), qualifications, operational window, and current status.
*   Deactivation/reactivation must not delete staff data but preserve it for audit and historical planning purposes.
*   Staff members must be searchable and filterable by id, name, status, and qualifications.

---

## Architecture Documentation

The system architecture is documented using the **C4+1 model**.

### Level 1 - Context (System Level)

High-level view showing the user interacting with the Port Management System.

**Process View:**

*   [Register Staff Member](level-1/process-view/ssd-create.puml) - User initiates staff member creation.
*   [Update Staff Member](level-1/process-view/ssd-update.puml) - User updates staff member details.
*   [Deactivate Staff Member](level-1/process-view/ssd-deactivate.puml) - User deactivates a staff member.
*   [Activate Staff Member](level-1/process-view/ssd-activate.puml) - User activates a staff member.
*   [Search/List Staff Members](level-1/process-view/ssd-search.puml) - User searches for staff members.

**Participants:** Logistics Operator (Administrator), Port Management System, Database

---

### Level 2 - Container (Application Level)

Shows the separation between frontend (SPA), backend (API), and database containers.

**Process View:**

*   [Register Staff Member](level-2/process-view/ssd-create.puml) - SPA → Backend API → Database interaction.
*   [Update Staff Member](level-2/process-view/ssd-update.puml) - Update flow with validation.
*   [Activate Staff Member](level-2/process-view/ssd-activate.puml) - Activation flow.
*   [Deactivate Staff Member](level-2/process-view/ssd-deactivate.puml) - Deactivation flow.
*   [Search/List Staff Members](level-2/process-view/ssd-search.puml) - Retrieval of staff member list.

**Participants:** User, SPA (Single Page App), Backend API, Database

---

### Level 3 - Component (Module Level)

Shows detailed component interactions including React components, services, controllers, and repositories.

**Process View:**

*   [Register Staff Member](level-3/process-view/ssd-create.puml) - Component-level create flow.
*   [Update Staff Member](level-3/process-view/ssd-update.puml) - Component-level update flow.
*   [Activate Staff Member](level-3/process-view/ssd-activate.puml) - Component-level activation flow.
*   [Deactivate Staff Member](level-3/process-view/ssd-deactivate.puml) - Component-level deactivation flow.
*   [Search/List Staff Members](level-3/process-view/ssd-search.puml) - Component-level search flow.

**Participants:** User, View (Component), Frontend Service, Backend Controller, Backend Service, Repository, Database

---

### Level 4 - Code (Implementation & Logical Level)

Detailed views showing the implementation structure and logical components.

**Implementation View:**

*   [Frontend Implementation](level-4/implementation-view/frontend_implementation_view.puml) - Directory structure and key files for the frontend application.

**Logical View:**

*   [Backend Logical View](level-4/logical-view/backend_logical_view.puml) - C4 Container diagram showing the backend components, including Controllers, Services, DTOs, and Repositories.

**Process View:**

*   [Register Staff Member](level-4/process-view/sd-create-staff-member.puml) - Sequence diagram for registering a staff member.
*   [Update Staff Member](level-4/process-view/sd-update-staff-member.puml) - Sequence diagram for updating a staff member.
*   [Activate Staff Member](level-4/process-view/sd-activate-staff-member.puml) - Sequence diagram for activating a staff member.
*   [Deactivate Staff Member](level-4/process-view/sd-deactivate-staff-member.puml) - Sequence diagram for deactivating a staff member.
*   [Search Staff Members](level-4/process-view/sd-search-staff-members.puml) - Sequence diagram for searching staff members.

**Key Implementation Details:**

*   **Frontend**: React components (`StaffMembersPage`, `StaffMemberFormDialog`) and hooks (`useStaffMemberForm`, `useStaffMemberList`) manage the UI and state.
*   **Backend**: `StaffMemberController` handles HTTP requests, delegating business logic to `StaffMemberService`.
*   **Domain**: `StaffMember` aggregate root manages state and invariants.
*   **Persistence**: `StaffMemberRepository` manages data access via Entity Framework Core.
