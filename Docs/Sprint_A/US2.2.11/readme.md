# User Story 2.2.11 — Staff Member Management

## 1. Context

A Logistics Operator needs to register, update, deactivate/reactivate and search operating staff members so that personnel availability and qualification state is accurately reflected in planning and resource assignment.

This user story covers the process of creating, updating, searching, and soft-deleting staff members and tracking status changes for audit and compliance.

### 1.1 List of issues

**Analysis:**

- Define StaffMember aggregate and supporting value objects (OperationalWindow, StatusChangeHistory).
- Enforce uniqueness (mecanographic Id, Email, Phone) and implement service-level checks.
- Model OperationalWindow and ensure validation (days, start/end times).
- Ensure deactivation is soft (INACTIVE) and status changes are audited.

**Design:**

- Define REST API endpoints and DTOs for create/update/search/deactivate/reactivate flows.
- Map domain validations to clear API error responses.
- Add database unique constraints for Id, Email and Phone.

**Implementation:**

- Implement `StaffMember` aggregate, `StaffMemberService` and `StaffMemberRepository`.
- Implement DTOs, validators and controller mappings.
- Implement `StatusChangeHistory` recording and add migration for unique indexes.

**Test:**

- Unit tests for domain validations and OperationalWindow behavior.
- Integration tests for API endpoints and uniqueness constraints.

---

## 2. Client Clarifications

- Mecanographic ID is the primary identifier and must be unique across the system.
- Email and Phone must also be unique; attempting to assign an email/phone already used by another active record should return a conflict error.
- Deactivation is a soft delete: the record remains in the database with Status = INACTIVE and is excluded from default search results unless explicitly requested.

---

## 3. Requirements

**As a** Logistics Operator  
**I want** to register, update, deactivate/reactivate and search operating staff members  
**So that** accurate personnel availability and qualifications are available for planning.

### Acceptance Criteria

- Each staff member record must include: mecanographic ID, short name, email, phone, qualifications, operational window and status.
- Mecanographic ID must be unique.
- Email and phone must be unique across all staff members.
- Staff members must be searchable by mecanographic ID, name (partial), or status.
- Operational window must define at least one day and have StartHour < EndHour.
- Deactivation preserves history (soft delete) and records the status change in StatusChangeHistory.

---

## 4. Analysis

### 4.1 Domain Model

**Entities:**

- `StaffMember` (Aggregate Root) — core entity with contact, qualifications, operational window and status.

**Value objects:**

- `OperationalWindow` — days of week, start and end times; validates StartHour < EndHour.
- `StatusChangeHistory` — timestamped audit entries recording status transitions.

**Services:**

- `StaffMemberService` — application service that orchestrates create/update/deactivate/reactivate and enforces cross-entity validation (qualifications existence).

**Repositories:**

- `IStaffMemberRepository` — persistence contract.
- `StaffMemberRepository` — EF Core implementation.

**DTOs:**

- `CreateStaffMemberDto`, `UpdateStaffMemberDto`, `StaffMemberDto`.

### 4.2 Business Rules

1. Id (mecanographic) is mandatory and unique.
2. Email and Phone are mandatory and unique.
3. OperationalWindow must include >=1 day and StartHour < EndHour.
4. Qualifications assigned must exist in the system.
5. Deactivation sets Status = INACTIVE and appends an entry to StatusChangeHistory.

---

## 5. Design

### 5.1 Realization

Controller (WebApi) → StaffMemberService (Application) → StaffMemberRepository (Infrastructure) → StaffMember aggregate (Domain) → ApplicationDbContext

### 5.2 Architecture overview

This feature follows the project's DDD layered architecture (Domain, Application, Infrastructure, WebApi). See module structure below.

### 5.3 C4+1 Model Documentation

The system architecture is documented across 4 levels with multiple views. Placeholders below follow the same layout as other user stories and can point to generated diagrams.

#### Level 1 - Context

![Logical view](level-1/logical-view/svg/components-Level_1___Logical_View_for_Port_Management_System_US2_2_11.svg)

![Scenario view](level-1/scenario-view/svg/use-case-Level_1___Scenario_View_for_Port_Management_System_US2_2_11.svg)

Process views (sequence diagrams):

- ![Create](level-1/process-view/svg/ssd-create-Level_1___Process_View__Register_Staff_Member__US2_2_11_.svg)
- ![Update](level-1/process-view/svg/ssd-update-Level_1___Process_View__Update_Staff_Member__US2_2_11_.svg)
- ![Deactivate](level-1/process-view/svg/ssd-deactivate-Level_1___Process_View__Deactivate_Staff_Member__US2_2_11_.svg)

#### Level 2 - Container

![Logical view](level-2/logical-view/svg/components-Level_2___Logical_View__Port_Management_System_Architecture__US2_2_11_.svg)

![Implementation view](level-2/implementation-view/svg/packages-Level_2___Implementation_View__Package_Structure__US2_2_11_.svg)

#### Level 3 - Component

![Logical view](level-3/logical-view/svg/components-Level_3___Logical_View__Staff_Member_Component_Architecture__US2_2_11_.svg)

![Implementation view](level-3/implementation-view/svg/packages-Level_3___Implementation_View__Packages___Register__Update__Deactivate_and_Search_Staff_Members__US2_2_11_.svg)

#### Level 4 - Code

![Logical/code view](level-4/logical-view/svg/components-Level_4___Logical_View__Detailed_Components___Staff_Member_Management_Module__US2_2_11_.svg)

---

## 6. API

- GET  /api/staffmembers?name={name}&status={status}&id={id}  — Search/list staff members (pagination & filtering)
- GET  /api/staffmembers/{id}                                — Get staff member by mecanographic ID
- POST /api/staffmembers                                     — Create/register a new staff member
- PUT  /api/staffmembers/{id}                                — Update an existing staff member
- PATCH /api/staffmembers/{id}/deactivate                    — Deactivate (soft-delete)
- PATCH /api/staffmembers/{id}/reactivate                    — Reactivate a previously deactivated member

Request/response examples are provided in the Examples section.

---

## 7. Data Model (detailed)

StaffMember
- Id: string — mecanographic identifier (primary id, unique)
- ShortName: string — required, max 100 chars
- Email: string — required, valid email format, unique
- Phone: string — required, valid phone format, unique
- Qualifications: List<string> — list of qualification codes (must reference existing qualifications)
- OperationalWindow: object — value object
  - DaysOfWeek: List<DayOfWeek> — at least one day required
  - StartHour: TimeSpan — required
  - EndHour: TimeSpan — required, must be after StartHour
- Status: enum — AVAILABLE | UNAVAILABLE | INACTIVE
- CreatedAt: DateTime — set on create
- UpdatedAt: DateTime — updated on change
- StatusChangeHistory: List<StatusChangeHistory> — audit entries with { previousStatus, newStatus, changedBy, timestamp }

## 8. Validation Rules

- All required fields must be present when creating or updating a staff member.
- Id (mecanographic) must be unique across all staff members. Reject duplicates at the service/repository level.
- Email must be a valid email address and unique across all staff members. When updating, a staff member may keep their current email but cannot take another staff member's email.
- Phone must be a valid phone number and unique across all staff members. Updating follows the same uniqueness rule as Email.
- Qualifications must reference existing qualification codes; invalid codes should be rejected by the application service.
- OperationalWindow must contain at least one day and StartHour < EndHour.
- Status transitions must be recorded in `StatusChangeHistory` with timestamp and actor (changedBy) information.
- Deactivation must be implemented as soft delete: set `Status = INACTIVE`, keep the record and audit the status change.
- Validation errors should return clear messages and appropriate HTTP status codes (400 Bad Request for invalid input, 409 Conflict for uniqueness violations, 404 Not Found for referenced qualification IDs that do not exist).

---

## 9. Examples

Create request

```json
POST /api/staffmembers
{
  "id": "M12345",
  "shortName": "John Doe",
  "email": "john.doe@port.com",
  "phone": "+351912345678",
  "qualifications": ["CRANE_OPERATOR", "FORKLIFT"],
  "operationalWindow": { "daysOfWeek": [1,2,3,4,5], "startHour": "08:00:00", "endHour": "17:00:00" }
}
```

Create response

```http
201 Created
Location: /api/staffmembers/M12345
{
  "id": "M12345",
  "shortName": "John Doe",
  "email": "john.doe@port.com",
  "phone": "+351912345678",
  "qualifications": ["CRANE_OPERATOR","FORKLIFT"],
  "status": "AVAILABLE",
  "createdAt": "2025-10-24T10:30:00Z"
}
```

Deactivate example

```
PATCH /api/staffmembers/M12345/deactivate
```

200 OK

---

## 8. Technical Implementation (notes)

- Backend: ASP.NET Core Web API (project uses .NET 6+)
- Persistence: EF Core with Repository + UnitOfWork patterns
- Domain: StaffMember aggregate root, OperationalWindow and StatusChangeHistory value objects
- Application: StaffMemberService with validation and uniqueness checks; QualificationService validates qualification codes
- WebApi: StaffMemberController maps DTOs to domain commands

## 9. Module structure

Backend/
- Domain/Staff/ — StaffMember, OperationalWindow, StaffStatus, StatusChangeHistory, repository interfaces
- Application/Staff/ — StaffMemberService, DTOs, validators
- Infrastructure/Staff/ — StaffMemberRepository, EF Core configurations, migrations
- WebApi/Controllers/ — StaffMemberController

## 10. Business rules & auditing

- Uniqueness for Id/Email/Phone enforced at repository/database level (unique indexes) and at service level to return friendly errors.
- Status change events recorded with timestamp, previousStatus, newStatus and changedBy in StatusChangeHistory.

## 11. Notes

