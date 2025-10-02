# User Story 2.2.12 – Physical Resources Management

## Overview

- **As a** Logistics Operator
- **I want** to register and manage physical resources (create, update, deactivate)
- **So that** they can be accurately considered during planning and scheduling operations.

## Description
This user story focuses on the management of **physical resources** within the Port Management System. These resources include cranes (fixed and mobile), trucks, and other equipment directly involved in vessel and yard operations. The goal is to maintain an accurate and up-to-date registry of all operational assets, their capabilities, and their current status to enable effective logistics planning and scheduling.

## Acceptance Criteria / Comments

- Resources include cranes (fixed and mobile), trucks, and other equipment directly involved in vessel and yard operations.
- Each resource must have a unique alpha-numeric code and a description.
- Each resource must store its operational capacity, which varies according to the kind of resource, and, if any, the assigned area (e.g., Dock A, Yard B).
- Additional properties must include:
  - Current availability status (active, inactive, under maintenance).
  - Setup time (in minutes), if relevant, before starting operations.
  - (Staff) Qualification requirements, ensuring only properly certified staff can be scheduled with the resource.
- Deactivation/reactivation must not delete resource data but preserve it for audit and historical planning purposes.
- Resources must be searchable and filterable by code, description, kind of resource, status.

## Dependencies/References

- This requirement is directly related to **US 2.2.11 (Staff Management)** and **US 2.2.13 (Qualifications Management)**, as resources require qualified staff to operate.

## Analysis

![System Sequence Diagram](svg\system-sequence-diagram-US2.2.12.svg)

## Main API Endpoints

- `GET /api/resources` — List all resources, with search and filter capabilities
- `GET /api/resources/{id}` — Get details of a specific resource
- `POST /api/resources` — Create a new resource
- `PUT /api/resources/{id}` — Update an existing resource
- `PATCH /api/resources/{id}/status` — Update the status of a resource (e.g., deactivate/reactivate)
- `GET /api/resources/search?code=...&kind=...&status=...` — Search and filter resources by various criteria

## Resource Model

| Field                     | Type                          | Validation & Comments                                                                 |
|---------------------------|-------------------------------|---------------------------------------------------------------------------------------|
| Id                        | int                           | Auto-generated                                                                        |
| Code                      | string                        | Required, Unique, Alphanumeric (e.g., "STS01", "TRK-A5")                              |
| Description               | string                        | Required                                                                              |
| Kind                      | string (enum)                 | Required. Allowed: `Crane_Fixed`, `Crane_Mobile`, `Truck`, `Other`                    |
| OperationalCapacity       | string                        | Required. Type-dependent description (e.g., "50 containers/hour", "2 containers/trip")|
| AssignedArea              | string?                       | Optional. The area the resource is primarily assigned to (e.g., "Dock A", "Yard B")   |
| Status                    | string (enum)                 | Required. Allowed: `Active`, `Inactive`, `UnderMaintenance`                           |
| SetupTimeMinutes          | int                           | Required, must be >= 0. Time needed to prepare the resource for operation.            |
| RequiredQualificationCodes| List\<string>                 | List of qualification codes (e.g., ["STS_OP", "TRK_DRV"]) required to operate this resource. References `Qualification` entity. |

## Validation Rules

- `Code` must be unique and alphanumeric.
- `Description`, `Kind`, `OperationalCapacity`, `Status`, and `SetupTimeMinutes` are required.
- `SetupTimeMinutes` must be a non-negative integer.
- The `Kind` must be one of the predefined enum values.
- The `Status` must be one of the predefined enum values.
- When deactivating (setting status to `Inactive`), the record is preserved, not deleted.

## Example Request (Create)

```json
POST /api/resources
{
  "code": "STS01",
  "description": "Ship-to-Shore Crane at Dock A",
  "kind": "Crane_Fixed",
  "operationalCapacity": "40 containers/hour",
  "assignedArea": "Dock A",
  "status": "Active",
  "setupTimeMinutes": 30,
  "requiredQualificationCodes": ["STS_OP"]
}
```

## Example Response (Success)

```json
201 Created
{
  "id": 1,
  "code": "STS01",
  "description": "Ship-to-Shore Crane at Dock A",
  "kind": "Crane_Fixed",
  "operationalCapacity": "40 containers/hour",
  "assignedArea": "Dock A",
  "status": "Active",
  "setupTimeMinutes": 30,
  "requiredQualificationCodes": ["STS_OP"]
}
```

## Example Request (Search/Filter)

```
GET /api/resources/search?kind=Crane_Fixed&status=Active
```

## Example Response (Search/Filter)

```json
200 OK
[
  {
    "id": 1,
    "code": "STS01",
    "description": "Ship-to-Shore Crane at Dock A",
    "kind": "Crane_Fixed",
    "operationalCapacity": "40 containers/hour",
    "assignedArea": "Dock A",
    "status": "Active",
    "setupTimeMinutes": 30,
    "requiredQualificationCodes": ["STS_OP"]
  },
  {
    "id": 3,
    "code": "STS02",
    "description": "Ship-to-Shore Crane at Dock B",
    "kind": "Crane_Fixed",
    "operationalCapacity": "45 containers/hour",
    "assignedArea": "Dock B",
    "status": "Active",
    "setupTimeMinutes": 25,
    "requiredQualificationCodes": ["STS_OP"]
  }
]
```

## Example Request (Update Status - Deactivate)

```json
PATCH /api/resources/1/status
{
  "status": "Inactive"
}
```

## Example Response (Update Status)
```
204 No Content
```

## Architecture Overview

This feature is part of the Port Management System backend, implemented in ASP.NET Core and C#. The architecture follows a layered approach:

- **Web Application (Frontend):** Interacts with users (Port Authority Officers, Agents, Operators, Administrators).
- **API Application (Backend):** Handles business logic, including resource management via the `ResourceController`.
- **Database (SQL Server):** Stores resource data, including their status, qualifications, and other attributes.

See the C4 diagrams in the `C4/` folder for details:

- **Context Diagram:** Shows the main actors and systems involved.
- **Container Diagram:** Details the main containers (Web App, API, Database) and their interactions.
- **Component Diagram:** Focuses on the API and its controllers, including `ResourceController`.

## Usage Flow

Typical usage flows for vessel type management:

1. **Create Resource:** Logistics Operator fills in resource details (code, description, kind, capacity, qualifications, etc.) and submits via frontend; API validates and stores in the database.
2. **Update Resource:** Operator selects a resource, edits its details (e.g., changes status to UnderMaintenance, updates capacity), and submits; API updates the record.
3. **Search/Filter Resources:** Operator queries resources by code, kind, status, or other criteria to view current assets and their availability.
4. **Deactivate Resource:** Operator deactivates a resource that is no longer in use; the record is preserved but marked as Inactive.

## Testing

- Functionality can be tested via API endpoints using tools like Postman or Scalar.
- Unit tests should cover domain and service logic and data validation.
- Integration tests should verify the interaction with the Qualifications service.

## Error Handling

- If required fields are missing or invalid (e.g., duplicate code, invalid kind), the API returns a 400 Bad Request with details.

- Attempting to update a non-existent resource returns 404 Not Found.

- If a referenced qualification code does not exist, the API returns a 400 Bad Request indicating the invalid qualification.

## Usage

This functionality ensures that all physical resources are properly cataloged and managed, providing the foundational data required for intelligent scheduling and resource allocation algorithms in subsequent sprints. It directly supports the goal of efficient and sustainable port operations by ensuring the right resources are available and correctly assigned.