# User Story 2.2.1 – Vessel Types Management

## Overview

This feature allows Port Authority Officers to manage vessel types within the Port Management System. Users can create and update vessel types to ensure consistent classification and define operational constraints for vessels.

## Main API Endpoints

- `GET /api/vesseltype` — List all vessel types
- `GET /api/vesseltype/{id}` — Get details of a specific vessel type
- `GET /api/vesseltype/search?nameOrDescription=...` — Search and filter vessel types by name or description
- `POST /api/vesseltype` — Create a new vessel type
- `PUT /api/vesseltype/{id}` — Update an existing vessel type

## VesselType Model

| Field            | Type   | Validation                          |
| ---------------- | ------ | ----------------------------------- |
| Id               | int    | Auto-generated                      |
| Name             | string | Required                            |
| Description      | string | Required                            |
| Capacity         | int    | Required, must be a positive number |
| MaxNumberOfRows  | int    | Required, must be a positive number |
| MaxNumberOfBays  | int    | Required, must be a positive number |
| MaxNumberOfTiers | int    | Required, must be a positive number |

## Validation Rules

- All fields except Id are required when creating or updating a vessel type.
- Capacity, MaxNumberOfRows, MaxNumberOfBays, and MaxNumberOfTiers must be positive integers.

## Example Request (Create)

```
POST /api/vesseltype
{
	"name": "Container Ship",
	"description": "Vessel designed to carry containers.",
	"capacity": 5000,
	"maxNumberOfRows": 20,
	"maxNumberOfBays": 10,
	"maxNumberOfTiers": 8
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
	"maxNumberOfTiers": 8
}
```

## Example Request (Get All)

```
GET /api/vesseltype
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
    "maxNumberOfTiers": 8
  },
  {
    "id": 2,
    "name": "Bulk Carrier",
    "description": "Vessel for bulk cargo.",
    "capacity": 3000,
    "maxNumberOfRows": 15,
    "maxNumberOfBays": 8,
    "maxNumberOfTiers": 6
  }
]
```

## Example Request (Get by Id)

```
GET /api/vesseltype/1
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
  "maxNumberOfTiers": 8
}
```

## Example Request (Search)

```
GET /api/vesseltype/search?nameOrDescription=container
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
    "maxNumberOfTiers": 8
  }
]
```

## Example Request (Update)

```
PUT /api/vesseltype/1
{
  "name": "Container Ship XL",
  "description": "Large container vessel.",
  "capacity": 7000,
  "maxNumberOfRows": 25,
  "maxNumberOfBays": 12,
  "maxNumberOfTiers": 10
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

## Dependencies

- **ASP.NET Core**: Web and API framework.
- **Entity Framework Core**: ORM for database access.
- **SQL Server**: Database engine.
- **Microsoft.EntityFrameworkCore.\* NuGet packages**: Used for migrations, context, and data access.

## Testing

- Functionality can be tested via API endpoints using tools like Postman or Swagger UI.
- Unit and integration tests should cover controller logic and data validation.

## Error Handling

- If required fields are missing or invalid, the API returns a 400 Bad Request with details.

## Usage

This functionality ensures that vessel types are properly managed, supporting consistent operations and future scalability of the port system.