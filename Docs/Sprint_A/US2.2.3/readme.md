# User Story 2.2.3 – Dock Management

## Overview

- **As a** Port Authority Officer
- **I want** to register and update docks  
- **So that** the system accurately reflects the docking capacity of the port.

## Description
    This user story focuses on the management of **docks** within the Port Management System.  
    The goal is to maintain an up-to-date record of available docks, including their physical characteristics and allowed vessel types.

## Acceptance Criteria / Comments

- A dock record must include a unique identifier, name/number, location within the port, and physical characteristics (e.g., length, depth, max draft).

- The officer must specify the vessel types allowed to berth there.

- Docks must be searchable and filterable by name, vessel type, and location.

## Dependencies/References

- This requirement is directly related to US 2.2.1 (Vessel Types Management), since each dock must reference valid vessel types that are allowed to berth.
- It also relates to future vessel visit management, as docks will be assigned to vessels during port operations.

## Analysis

![System Sequence Diagram](svg/system-sequence-diagram-US2.2.3-System_Sequence_Diagram___US2_2_3___Manage_Docks.svg)

## Main API Endpoints

- `GET /api/dock` — List all docks
- `GET /api/dock/{id}` — Get details of a specific dock
- `GET /api/dock/search?nameOrLocation=...` — Search and filter docks by name or location
- `GET /api/dock/search?vesselTypeId=...` — Filter docks by allowed vessel type
- `POST /api/dock` — Create a new dock
- `PUT /api/dock/{id}` — Update an existing dock

## Dock Model

| Field               | Type             | Validation                          |
|---------------------|------------------|-------------------------------------|
| Id                  | int              | Auto-generated                      |
| Name                | string           | Required, max 100 characters        |
| Terminal            | string           | Required, max 100 characters        |
| Berth               | string           | Required, max 100 characters        |
| X                   | double           | Required (3D coordinate)            |
| Y                   | double           | Required (3D coordinate)            |
| Z                   | double           | Required (3D coordinate)            |
| Length              | double           | Required, must be a positive number |
| Depth               | double           | Required, must be a positive number |
| MaxDraft            | double           | Required, must be a positive number |
| NumberOfSTSCranes   | int              | Required, must be a positive number |
| AllowedVesselTypes  | List<VesselType> | List of vessel types allowed        |

**Note:** Terminal, Berth, and coordinates (X, Y, Z) form the `DockLocation` value object that represents the dock's position in the port.

## Validation Rules

- All fields except Id and AllowedVesselTypes are required when creating or updating a dock.
- Terminal and Berth form the dock's location within the port.
- X, Y, Z coordinates enable 3D visualization of the dock position.
- Length, Depth, MaxDraft, and NumberOfSTSCranes must be positive numbers.
- AllowedVesselTypeIds in DTOs must reference existing vessel types.

## Example Request (Create)

```json
POST /api/dock
{
	"name": "Dock A1",
	"terminal": "North Terminal",
	"berth": "Berth 1",
	"length": 350.0,
	"depth": 15.0,
	"maxDraft": 12.5,
	"numberOfSTSCranes": 4,
	"x": 100.0,
	"y": 200.0,
	"z": 0.0,
	"allowedVesselTypeIds": [1, 2, 3]
}
```

## Example Response (Success)

```json
201 Created
{
	"id": 1,
	"name": "Dock A1",
	"location": {
		"terminal": "North Terminal",
		"berth": "Berth 1",
		"x": 100.0,
		"y": 200.0,
		"z": 0.0
	},
	"length": 350.0,
	"depth": 15.0,
	"maxDraft": 12.5,
	"numberOfSTSCranes": 4,
	"allowedVesselTypes": [
		{
			"id": 1,
			"name": "Container Ship",
			"description": "Vessel designed to carry containers.",
			"capacity": 5000,
			"dimensions": {
				"maxNumberOfRows": 20,
				"maxNumberOfBays": 10,
				"maxNumberOfTiers": 8
			}
		},
		{
			"id": 2,
			"name": "Bulk Carrier",
			"description": "Vessel for bulk cargo.",
			"capacity": 3000,
			"dimensions": {
				"maxNumberOfRows": 15,
				"maxNumberOfBays": 8,
				"maxNumberOfTiers": 6
			}
		}
	]
}
```

## Example Request (Get All)

```
GET /api/dock
```

## Example Response (Get All)

```json
200 OK
[
  {
    "id": 1,
    "name": "Dock A1",
    "location": {
      "terminal": "North Terminal",
      "berth": "Berth 1",
      "x": 100.0,
      "y": 200.0,
      "z": 0.0
    },
    "length": 350.0,
    "depth": 15.0,
    "maxDraft": 12.5,
    "numberOfSTSCranes": 4,
    "allowedVesselTypes": []
  },
  {
    "id": 2,
    "name": "Dock A2",
    "location": {
      "terminal": "North Terminal",
      "berth": "Berth 2",
      "x": 150.0,
      "y": 250.0,
      "z": 0.0
    },
    "length": 400.0,
    "depth": 18.0,
    "maxDraft": 15.0,
    "numberOfSTSCranes": 5,
    "allowedVesselTypes": []
  }
]
```

## Example Request (Get by Id)

```
GET /api/dock/1
```

## Example Response (Get by Id)

```json
200 OK
{
  "id": 1,
  "name": "Dock A1",
  "location": {
    "terminal": "North Terminal",
    "berth": "Berth 1",
    "x": 100.0,
    "y": 200.0,
    "z": 0.0
  },
  "length": 350.0,
  "depth": 15.0,
  "maxDraft": 12.5,
  "numberOfSTSCranes": 4,
  "allowedVesselTypes": [
    {
      "id": 1,
      "name": "Container Ship",
      "description": "Vessel designed to carry containers.",
      "capacity": 5000,
      "dimensions": {
        "maxNumberOfRows": 20,
        "maxNumberOfBays": 10,
        "maxNumberOfTiers": 8
      }
    }
  ]
}
```

## Example Request (Search by Name/Location)

```
GET /api/dock/search?nameOrLocation=north
```

## Example Response (Search)

```json
200 OK
[
  {
    "id": 1,
    "name": "Dock A1",
    "location": {
      "terminal": "North Terminal",
      "berth": "Berth 1",
      "x": 100.0,
      "y": 200.0,
      "z": 0.0
    },
    "length": 350.0,
    "depth": 15.0,
    "maxDraft": 12.5,
    "numberOfSTSCranes": 4,
    "allowedVesselTypes": []
  },
  {
    "id": 2,
    "name": "Dock A2",
    "location": {
      "terminal": "North Terminal",
      "berth": "Berth 2",
      "x": 150.0,
      "y": 250.0,
      "z": 0.0
    },
    "length": 400.0,
    "depth": 18.0,
    "maxDraft": 15.0,
    "numberOfSTSCranes": 5,
    "allowedVesselTypes": []
  }
]
```

## Example Request (Filter by Vessel Type)

```
GET /api/dock/search?vesselTypeId=1
```

## Example Response (Filter by Vessel Type)

```json
200 OK
[
  {
    "id": 1,
    "name": "Dock A1",
    "location": {
      "terminal": "North Terminal",
      "berth": "Berth 1",
      "x": 100.0,
      "y": 200.0,
      "z": 0.0
    },
    "length": 350.0,
    "depth": 15.0,
    "maxDraft": 12.5,
    "numberOfSTSCranes": 4,
    "allowedVesselTypes": [
      {
        "id": 1,
        "name": "Container Ship",
        "description": "Vessel designed to carry containers.",
        "capacity": 5000,
        "dimensions": {
          "maxNumberOfRows": 20,
          "maxNumberOfBays": 10,
          "maxNumberOfTiers": 8
        }
      }
    ]
  }
]
```

## Example Request (Update)

```json
PUT /api/dock/1
{
  "name": "Dock A1 - Extended",
  "terminal": "North Terminal",
  "berth": "Berth 1 Extended",
  "length": 400.0,
  "depth": 18.0,
  "maxDraft": 15.0,
  "numberOfSTSCranes": 6,
  "x": 110.0,
  "y": 210.0,
  "z": 0.0
}
```

## Example Response (Update)

```
204 No Content
```

## Architecture Overview

This feature is part of the Port Management System backend, implemented in ASP.NET Core and C#. The architecture follows a layered approach:

- **Web Application (Frontend):** Interacts with users (Port Authority Officers, Agents, Operators, Administrators).
- **API Application (Backend):** Handles business logic, including dock management via the `DockController`.
- **Database (SQL Server):** Stores dock data and relationships with vessel types.

See the C4 diagrams in the `C4/` folder for details:

- **Context Diagram:** Shows the main actors and systems involved.
- **Container Diagram:** Details the main containers (Web App, API, Database) and their interactions.
- **Component Diagram:** Focuses on the API and its controllers, including `DockController`.

## Usage Flow

Typical usage flows for dock management:

1. **Create Dock:** Officer fills in dock details (name, location, physical characteristics) and selects allowed vessel types; API validates and stores in database.
2. **Update Dock:** Officer selects a dock, edits details, and submits; API updates the record.
3. **Search/List Docks:** Officer or other users query docks by name/location or filter by allowed vessel types.
4. **Filter by Vessel Type:** System shows only docks that can accommodate a specific vessel type, useful for vessel assignment planning.
