# User Story 2.2.11 – Staff Member Management

## Overview

- **As a** Logistics Operator
- **I want** to register, update, deactivate and search operating staff members
- **So that** I can reflect the real availability of personnel and ensure that only qualified staff is assigned to resources during planning.

## Description

This user story focuses on the management of **operating staff members** within the Port Management System.  
The goal is to maintain an up-to-date record of operational personnel, their qualifications, availability windows, and status, ensuring that only qualified and available staff members are assigned to port resources during operational planning.

## Acceptance Criteria / Comments

- Each staff member must include key attributes such as mecanographic ID, short name, email, phone, qualifications, operational window, and status.

- The system must validate that the mecanographic ID is unique.

- Staff members must be searchable by mecanographic ID, name, or status.

- Staff qualifications must reference existing qualification codes maintained in the system.

- The operational window defines the days of the week and time range when the staff member is available.

- Deactivation preserves historical data (soft delete) - the staff member record is not physically removed but marked as INACTIVE.

- Status changes are audited with a history log (StatusChangeHistory).

## Dependencies/References

- This requirement is directly related to **Qualification Management** (US 2.2.13), since each staff member must reference valid qualifications.
- It also relates to **Resource Management** (US 2.2.12), as qualified staff members are assigned to physical resources during operational planning.
- The system enforces GDPR compliance by preserving staff history even after deactivation.

## Analysis

The Staff Member module implements a complete CRUD workflow with soft delete capabilities and audit trail for status changes. The implementation follows Domain-Driven Design principles with clear separation between domain logic, application services, and infrastructure concerns.

## Main API Endpoints

- `POST /api/staffmember` — Register a new staff member
- `PUT /api/staffmember/{id}` — Update an existing staff member
- `PATCH /api/staffmember/{id}/deactivate` — Deactivate a staff member (soft delete)
- `PATCH /api/staffmember/{id}/reactivate` — Reactivate a deactivated staff member
- `GET /api/staffmember/{id}` — Get details of a specific staff member by mecanographic ID
- `GET /api/staffmember?id={id}&name={name}&status={status}` — Search and filter staff members

## StaffMember Model

| Field              | Type                  | Validation                                                                 |
| ------------------ | --------------------- | -------------------------------------------------------------------------- |
| Id                 | StaffMemberId (string)| Required, must be unique (mecanographic number)                            |
| ShortName          | string                | Required, max 100 characters                                               |
| Email              | Email (value object)  | Required, must be valid email format, **must be unique**                   |
| Phone              | Phone (value object)  | Required, must be valid phone format, **must be unique**                   |
| Qualifications     | List<string>          | List of qualification codes (must reference existing qualifications)       |
| OperationalWindow  | OperationalWindow     | Required, defines days of week and time range (StartHour < EndHour)        |
| Status             | StaffStatus (enum)    | AVAILABLE, UNAVAILABLE, or INACTIVE                                        |
| CreatedAt          | DateTime              | Automatically set on creation                                              |
| UpdatedAt          | DateTime              | Automatically updated on changes                                           |
| StatusChangeHistory| List<StatusChangeHistory> | Audit trail for all status changes                                     |

## StaffStatus Enum

- `AVAILABLE` - Staff member is active and available for assignment
- `UNAVAILABLE` - Staff member is active but temporarily unavailable
- `INACTIVE` - Staff member has been deactivated (soft delete)

## OperationalWindow Value Object

Represents the time availability of a staff member:

| Field       | Type              | Validation                                    |
| ----------- | ----------------- | --------------------------------------------- |
| DaysOfWeek  | List<DayOfWeek>   | Required, at least one day must be specified  |
| StartHour   | TimeSpan          | Required                                      |
| EndHour     | TimeSpan          | Required, must be after StartHour             |

## Validation Rules

- All fields are required when creating or updating a staff member.
- Mecanographic ID (Id) must be unique across all staff members.
- **Email must be unique across all staff members** (cannot register with an email already in use).
- Email must follow standard email format validation.
- **Phone number must be unique across all staff members** (cannot register with a phone already in use).
- Phone must follow valid phone format.
- Qualifications must reference existing qualification codes in the system.
- OperationalWindow must have at least one day of the week specified.
- StartHour must be before EndHour in the operational window.
- Deactivation preserves all historical data (soft delete pattern).
- Status changes are logged in StatusChangeHistory with timestamp.
- When updating a staff member, the system allows keeping the same email/phone but prevents using another staff member's email/phone.

## Example Request (Register)

```json
POST /api/staffmember
{
  "id": "M12345",
  "shortName": "John Doe",
  "email": "john.doe@port.com",
  "phone": "+351912345678",
  "qualifications": ["CRANE_OPERATOR", "FORKLIFT"],
  "daysOfWeek": [1, 2, 3, 4, 5],
  "startHour": "08:00:00",
  "endHour": "17:00:00"
}
```

## Example Response (Success)

```json
201 Created
{
  "id": "M12345",
  "shortName": "John Doe",
  "email": "john.doe@port.com",
  "phone": "+351912345678",
  "qualifications": ["CRANE_OPERATOR", "FORKLIFT"],
  "daysOfWeek": [1, 2, 3, 4, 5],
  "startHour": "08:00:00",
  "endHour": "17:00:00",
  "status": "AVAILABLE",
  "createdAt": "2025-10-24T10:30:00Z",
  "updatedAt": "2025-10-24T10:30:00Z"
}
```

## Example Request (Update)

```json
PUT /api/staffmember/M12345
{
  "shortName": "John Doe",
  "email": "john.doe@port.com",
  "phone": "+351912345678",
  "qualifications": ["CRANE_OPERATOR", "FORKLIFT", "SAFETY_INSPECTOR"],
  "daysOfWeek": [1, 2, 3, 4],
  "startHour": "09:00:00",
  "endHour": "18:00:00"
}
```

## Example Request (Deactivate)

```
PATCH /api/staffmember/M12345/deactivate
```

Response:
```
200 OK
```

## Example Request (Search)

```
GET /api/staffmember?name=John&status=AVAILABLE
```

## Technical Implementation

### Technology Stack

- **Backend Framework**: ASP.NET Core Web API (.NET 6+)
- **Database**: SQL Server (via Entity Framework Core)
- **Architecture Pattern**: Domain-Driven Design (DDD) with Clean Architecture
- **Persistence**: Repository Pattern with Unit of Work

### Module Structure

```
Backend/
├── Domain/Staff/
│   ├── StaffMember.cs (Aggregate Root)
│   ├── StaffMemberId.cs (Value Object)
│   ├── Qualification.cs (Entity)
│   ├── QualificationId.cs (Value Object)
│   ├── OperationalWindow.cs (Value Object)
│   ├── StaffStatus.cs (Enum)
│   ├── StatusChangeHistory.cs (Value Object)
│   ├── IStaffMemberRepository.cs (Interface)
│   └── IQualificationRepository.cs (Interface)
├── Application/Staff/
│   ├── StaffMemberService.cs (Application Service)
│   ├── QualificationService.cs (Application Service)
│   └── Dtos/
│       ├── CreateStaffMemberDto.cs
│       ├── UpdateStaffMemberDto.cs
│       └── StaffMemberResponseDto.cs
├── Infrastructure/Staff/
│   ├── StaffMemberRepository.cs (Repository Implementation)
│   ├── StaffMemberConfiguration.cs (EF Core Configuration)
│   ├── QualificationRepository.cs (Repository Implementation)
│   └── QualificationConfiguration.cs (EF Core Configuration)
└── WebApi/Controllers/
    └── StaffMemberController.cs (REST API Controller)
```

### Key Components

1. **StaffMember (Aggregate Root)**: Core domain entity with business logic for registration, update, deactivation, and reactivation.

2. **StaffMemberService**: Orchestrates business operations, validates qualifications, and coordinates with repositories.

3. **QualificationService**: Validates that qualification codes exist before assigning them to staff members.

4. **StaffMemberRepository**: Handles persistence and retrieval with filtering capabilities.

5. **StaffMemberController**: REST API endpoints with proper HTTP verbs and status codes.

### Business Rules (Domain Layer)

- Staff member ID uniqueness is enforced at both domain and database levels
- Status transitions are validated (e.g., can only deactivate if not already INACTIVE)
- All status changes are logged with timestamps
- Operational window validation ensures logical time ranges
- Qualification codes are validated against existing qualifications

### Soft Delete Pattern

The system implements soft delete (deactivation) rather than physical deletion to:
- Preserve historical data for audit and compliance (GDPR)
- Maintain referential integrity with other entities (e.g., resource assignments)
- Allow reactivation if needed
- Track when and why staff members were deactivated

## Architectural Documentation Structure

This documentation follows the **C4 Model** with 4 progressive levels of detail:

### Level 1 - System Context
- **Logical View**: Shows the Port Management System and external actors (Logistics Operator, IAM Provider, Database)
- **Process View**: High-level system sequence diagrams for register, update, deactivate, and search operations
- **Scenario View**: Use case diagram showing Logistics Operator interactions

### Level 2 - Container Level
- **Implementation View**: Package structure showing Web Application, API, and Database containers
- **Logical View**: Container architecture with technology choices (ASP.NET Core, SQL Server)
- **Process View**: Sequence diagrams showing interactions between containers
- **Scenario View**: Use case diagram at container level

### Level 3 - Component Level
- **Implementation View**: Detailed package/namespace structure
- **Logical View**: Component relationships (Controller → Service → Repository → Database)
- **Physical View**: Deployment diagram showing how components are deployed
- **Process View**: Detailed sequence diagrams showing component interactions

### Level 4 - Code Level
- **Implementation View**: Complete class diagram with all classes, interfaces, and relationships
- **Logical View**: Detailed component diagram showing dependencies
- **Physical View**: Database schema and infrastructure configuration
- **Process View**: Detailed sequence diagrams with method calls and data flow

## How to Read the Diagrams

- **`.puml` files**: PlantUML source files that can be rendered using PlantUML tools
- **`svg/` folders**: Pre-rendered SVG images for quick viewing
- Follow the progression: Level 1 → Level 2 → Level 3 → Level 4 for increasing detail
- Each level builds upon the previous, zooming into implementation specifics

## Notes

- This documentation was made based on the actual implemented code in the LEI-SEM5-PI-2025-26-3DE-02 project
- All class names, method signatures, and relationships reflect the real implementation
- The diagrams maintain consistency with the Domain-Driven Design approach used throughout the project
- Status change audit trail provides full traceability for compliance and operational analysis
