# User Story 2.2.1 – Vessel Types Management

## Overview

- **As a** Port Authority Officer
- **I want** to create and update vessel type (create, update)
- **So that** that vessels can be classified consistently and their operational constraints are properly defined.

## Description

    This user story focuses on the management of **the possible vessel types** within the Port Management System.
    The goal is to maintain an up-to-date record of existing vessel types.

## Acceptance Criteria / Comments

- Vessel types must include attributes such as name, description, capacity, and operational constraints (e.g.: maximum number of rows, bays, and tiers).

- Vessel types must include physical measurements (length, beam, and draft) to define vessel dimensions.

- Vessel types must be available for reference when registering vessel records.

- Vessel types must be searchable and filterable by name and description.

- The system must validate that capacity does not exceed the physical container slot limit based on dimensions.

- The system must validate realistic vessel proportions (beam < length, draft < beam/2).

## Dependencies/References

- This requirement is directly related to US 2.2.2 (Register and update vessel records), since each vessel must reference a valid vessel type.
- It also relates to the System Description, section 3.1.3 (Vessels), which defines the importance of vessel categories (e.g., feeder, Panamax, Post-Panamax, ULCV) in determining operational constraints such as dock size, crane requirements, and cargo capacity ("The size, type, and cargo capacity of a vessel strongly influence its operational needs at the port, such as the length of dock required, the number of STS cranes that can be engaged, and the volume of containers to be handled.").

## Analysis

![System Sequence Diagram](svg\US2.2.1-System_Sequence_Diagram_Manage_Vessel_Types.svg)

## Main API Endpoints

- `GET /api/vessel-type` — List all vessel types
- `GET /api/vessel-type/{id}` — Get details of a specific vessel type
- `GET /api/vessel-type/search?nameOrDescription=...` — Search and filter vessel types by name or description
- `POST /api/vessel-type` — Create a new vessel type
- `PUT /api/vessel-type/{id}` — Update an existing vessel type

## VesselType Model

| Field            | Type   | Validation                                                       |
| ---------------- | ------ | ---------------------------------------------------------------- |
| Id               | int    | Auto-generated                                                   |
| Name             | string | Required                                                         |
| Description      | string | Required                                                         |
| Capacity         | int    | Required, must be positive, cannot exceed dimensions capacity    |
| MaxNumberOfRows  | int    | Required, must be a positive number                              |
| MaxNumberOfBays  | int    | Required, must be a positive number                              |
| MaxNumberOfTiers | int    | Required, must be a positive number                              |
| Length           | double | Required, must be positive (in meters)                           |
| Beam             | double | Required, must be positive, must be less than Length (in meters) |
| Draft            | double | Required, must be positive, must be less than Beam/2 (in meters) |

## Validation Rules

- All fields except Id are required when creating or updating a vessel type.
- Capacity, MaxNumberOfRows, MaxNumberOfBays, and MaxNumberOfTiers must be positive integers.
- Capacity cannot exceed the maximum possible container slots (MaxNumberOfBays × MaxNumberOfRows × MaxNumberOfTiers).
- Length, Beam, and Draft must be positive numbers.
- Beam must be less than Length.
- Draft must be less than Beam/2 (to ensure realistic vessel proportions).

## Example Request (Create)

```
POST /api/vessel-type
{
	"name": "Container Ship",
	"description": "Vessel designed to carry containers.",
	"capacity": 5000,
	"maxNumberOfRows": 20,
	"maxNumberOfBays": 10,
	"maxNumberOfTiers": 8,
	"length": 300.0,
	"beam": 40.0,
	"draft": 15.0
}
```

## Example Response (Success)

```
201 Created
{
	"id": 1,
	"name": "Container Ship",
	"description": "Vessel designed to carry containers.",
	"capacity": 5000,
	"maxNumberOfRows": 20,
	"maxNumberOfBays": 10,
	"maxNumberOfTiers": 8,
	"length": 300.0,
	"beam": 40.0,
	"draft": 15.0
}
```

## Example Request (Get All)

```
GET /api/vessel-type
```

## Example Response (Get All)

```
200 OK
[
  {
    "id": 1,
    "name": "Container Ship",
    "description": "Vessel designed to carry containers.",
    "capacity": 5000,
    "maxNumberOfRows": 20,
    "maxNumberOfBays": 10,
    "maxNumberOfTiers": 8,
    "length": 300.0,
    "beam": 40.0,
    "draft": 15.0
  },
  {
    "id": 2,
    "name": "Bulk Carrier",
    "description": "Vessel for bulk cargo.",
    "capacity": 3000,
    "maxNumberOfRows": 15,
    "maxNumberOfBays": 8,
    "maxNumberOfTiers": 6,
    "length": 250.0,
    "beam": 35.0,
    "draft": 12.0
  }
]
```

## Example Request (Get by Id)

```
GET /api/vessel-type/1
```

## Example Response (Get by Id)

```
200 OK
{
  "id": 1,
  "name": "Container Ship",
  "description": "Vessel designed to carry containers.",
  "capacity": 5000,
  "maxNumberOfRows": 20,
  "maxNumberOfBays": 10,
  "maxNumberOfTiers": 8,
  "length": 300.0,
  "beam": 40.0,
  "draft": 15.0
}
```

## Example Request (Search)

```
GET /api/vessel-type/search?nameOrDescription=container
```

## Example Response (Search)

```
200 OK
[
  {
    "id": 1,
    "name": "Container Ship",
    "description": "Vessel designed to carry containers.",
    "capacity": 5000,
    "maxNumberOfRows": 20,
    "maxNumberOfBays": 10,
    "maxNumberOfTiers": 8,
    "length": 300.0,
    "beam": 40.0,
    "draft": 15.0
  }
]
```

## Example Request (Update)

```
PUT /api/vessel-type/1
{
  "name": "Container Ship XL",
  "description": "Large container vessel.",
  "capacity": 7000,
  "maxNumberOfRows": 25,
  "maxNumberOfBays": 12,
  "maxNumberOfTiers": 10,
  "length": 350.0,
  "beam": 45.0,
  "draft": 18.0
}
```

## Example Response (Update)

```
204 No Content
```

## Architecture Overview

This feature is part of the Port Management System backend, implemented in ASP.NET Core and C#. The architecture follows a layered approach:

- **Web Application (Frontend):** Interacts with users (Port Authority Officers, Agents, Operators, Administrators).
- **API Application (Backend):** Handles business logic, including vessel type management via the `VesselTypeController`.
- **Database (SQL Server):** Stores vessel type data and other domain entities.

See the C4 diagrams in the `C4/` folder for details:

- **Context Diagram:** Shows the main actors and systems involved.
- **Container Diagram:** Details the main containers (Web App, API, Database) and their interactions.
- **Component Diagram:** Focuses on the API and its controllers, including `VesselTypeController`.

## Usage Flow

Typical usage flows for vessel type management:

1. **Create Vessel Type:** Officer fills in vessel type details and submits via frontend; API validates and stores in database.
2. **Update Vessel Type:** Officer selects a vessel type, edits details, and submits; API updates the record.
3. **Search/List Vessel Types:** Officer or other users query vessel types by name/description or list all.

## Testing

- Functionality can be tested via API endpoints using tools like Postman or Scalar.
- Unit tests should cover domain and service logic and data validation.

## Error Handling

- If required fields are missing or invalid, the API returns a 400 Bad Request with details.

## Usage

This functionality ensures that vessel types are properly managed, supporting consistent operations and future scalability of the port system.
