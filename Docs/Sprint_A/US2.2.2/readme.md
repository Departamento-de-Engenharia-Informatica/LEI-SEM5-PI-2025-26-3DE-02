# User Story 2.2.2 – Vessel Management

## Overview

- **As a** Port Authority Officer
- **I want** to register and update vessel record (create, update)
- **So that** valid vessels can be referenced in visit notifications.

## Description

This user story focuses on the management of **the possible vessel records** within the Port Management System.  
The goal is to maintain an up-to-date record of existing vessel records.

## Acceptance Criteria / Comments

- Each vessel record must include key attributes such as IMO number, vessel name, vessel type and operator/owner.

- The system must validate that the IMO number follows the official format (seven digits with a check digit), otherwise reject it.

- Vessel records must be searchable by IMO number, name, or operator.

- Vessel record measurements (length, beam, draft) must not exceed the maximum allowed by the vessel type.

## Dependencies/References

- This requirement is directly related to US 2.2.1 (Register and update vessel types), since each vessel must reference a valid vessel type.
- It also relates to the System Description, section 3.1.3 (Vessels), which defines the importance of vessel categories (e.g., feeder, Panamax, Post-Panamax, ULCV) in determining operational constraints such as dock size, crane requirements, and cargo capacity ("The size, type, and cargo capacity of a vessel strongly influence its operational needs at the port, such as the length of dock required, the number of STS cranes that can be engaged, and the volume of containers to be handled.").

## Analysis

![System Sequence Diagram](svg\US2.2.2-System_Sequence_Diagram_Manage_Vessels.svg)

## Main API Endpoints

- `GET /api/vessel-record` — List all vessel records
- `GET /api/vessel-record/{imo}` — Get details of a specific vessel record by IMO number
- `GET /api/vessel-record/search?imoOrNameOrOperator=...` — Search and filter vessel records by IMO, name or operator
- `POST /api/vessel-record` — Create a new vessel record
- `PUT /api/vessel-record/{imo}` — Update an existing vessel record

## VesselRecord Model

| Field        | Type   | Validation                                                                  |
| ------------ | ------ | --------------------------------------------------------------------------- |
| ImoNumber    | string | Required, must follow IMO format (IMO XXXXXXX with valid check digit)       |
| Name         | string | Required, must be unique                                                    |
| VesselTypeId | int    | Required, must reference an existing vessel type                            |
| OwnerName    | string | Required                                                                    |
| OperatorName | string | Required                                                                    |
| Length       | double | Required, must be positive, cannot exceed vessel type's max length (meters) |
| Beam         | double | Required, must be positive, cannot exceed vessel type's max beam (meters)   |
| Draft        | double | Required, must be positive, cannot exceed vessel type's max draft (meters)  |

## IMO Number Format

- Must start with "IMO " prefix
- Followed by exactly 7 digits
- The last digit is a check digit calculated using a weighted sum algorithm
- Example: `IMO 1234567` (where 7 is the valid check digit for 123456)

## Validation Rules

- All fields are required when creating or updating a vessel record.
- IMO number must be unique and follow the official IMO format with valid check digit.
- Name must be unique across all vessel records.
- VesselTypeId must reference an existing vessel type in the system.
- Length, Beam, and Draft must be positive numbers.
- Vessel measurements (Length, Beam, Draft) cannot exceed the maximum values defined in the associated vessel type.
- Beam must be less than Length (enforced by VesselMeasurements value object).
- Draft must be less than Beam/2 (enforced by VesselMeasurements value object).

## Example Request (Create)

```
POST /api/vessel-record
{
  "imoNumber": 123456,
  "name": "Pacific Carrier",
  "vesselTypeId": 1,
  "ownerName": "Ocean Shipping Ltd",
  "operatorName": "Global Maritime Corp",
  "length": 350.0,
  "beam": 45.0,
  "draft": 15.0
}
```

## Example Response (Success)

```
201 Created
{
  "imoNumber": "IMO 1234567",
  "name": "Pacific Carrier",
  "ownerName": "Ocean Shipping Ltd",
  "operatorName": "Global Maritime Corp",
  "length": 350.0,
  "beam": 45.0,
  "draft": 15.0,
  "vesselType": {
    "name": "Container Ship",
    "description": "Large container vessel",
    "capacity": 20000,
    "maxNumberOfRows": 10,
    "maxNumberOfBays": 20,
    "maxNumberOfTiers": 8
  }
}
```

## Example Request (Get All)

```
GET /api/vessel-record
```

## Example Response (Get All)

```
200 OK
[
  {
    "imoNumber": "IMO 1234567",
    "name": "Pacific Carrier",
    "ownerName": "Ocean Shipping Ltd",
    "operatorName": "Global Maritime Corp",
    "length": 350.0,
    "beam": 45.0,
    "draft": 15.0,
    "vesselType": {
      "name": "Container Ship",
      "description": "Large container vessel",
      "capacity": 20000,
      "maxNumberOfRows": 10,
      "maxNumberOfBays": 20,
      "maxNumberOfTiers": 8
    }
  }
]
```

## Example Request (Get by IMO)

```
GET /api/vessel-record/IMO 1234567
```

## Example Response (Get by IMO)

```
200 OK
{
  "imoNumber": "IMO 1234567",
  "name": "Pacific Carrier",
  "ownerName": "Ocean Shipping Ltd",
  "operatorName": "Global Maritime Corp",
  "length": 350.0,
  "beam": 45.0,
  "draft": 15.0,
  "vesselType": {
    "name": "Container Ship",
    "description": "Large container vessel",
    "capacity": 20000,
    "maxNumberOfRows": 10,
    "maxNumberOfBays": 20,
    "maxNumberOfTiers": 8
  }
}
```

## Example Request (Search)

```
GET /api/vessel-record/search?imoOrNameOrOperator=pacific
```

## Example Response (Search)

```
200 OK
[
  {
    "imoNumber": "IMO 1234567",
    "name": "Pacific Carrier",
    "ownerName": "Ocean Shipping Ltd",
    "operatorName": "Global Maritime Corp",
    "length": 350.0,
    "beam": 45.0,
    "draft": 15.0,
    "vesselType": {
      "name": "Container Ship",
      "description": "Large container vessel",
      "capacity": 20000,
      "maxNumberOfRows": 10,
      "maxNumberOfBays": 20,
      "maxNumberOfTiers": 8
    }
  }
]
```

## Example Request (Update)

```
PUT /api/vessel-record/IMO 1234567
{
  "name": "Pacific Carrier II",
  "vesselTypeId": 1,
  "ownerName": "Ocean Shipping Ltd",
  "operatorName": "Global Maritime Corp",
  "length": 360.0,
  "beam": 46.0,
  "draft": 16.0
}
```

## Example Response (Update)

```
204 No Content
```

## Architecture Overview

This feature is part of the Port Management System backend, implemented in ASP.NET Core and C#. The architecture follows a layered approach:

- **Web Application (Frontend):** Interacts with users (Port Authority Officers, Agents, Operators, Administrators).
- **API Application (Backend):** Handles business logic, including vessel record management via the `VesselRecordController`.
- **Database (SQL Server):** Stores vessel record data and other domain entities.

See the C4 diagrams in the `C4/` folder for details:

- **Context Diagram:** Shows the main actors and systems involved.
- **Container Diagram:** Details the main containers (Web App, API, Database) and their interactions.
- **Component Diagram:** Focuses on the API and its controllers, including `VesselRecordController`.

## Usage Flow

Typical usage flows for vessel record management:

1. **Create Vessel Record:** Officer fills in vessel record details (including valid IMO number) and submits via frontend; API validates IMO format, checks vessel type limits, and stores in database.
2. **Update Vessel Record:** Officer selects a vessel record, edits details, and submits; API validates and updates the record.
3. **Search/List Vessel Records:** Officer or other users query vessel records by IMO, name, or operator, or list all.

## Testing

- Functionality can be tested via API endpoints using tools like Postman or Scalar.
- Unit tests should cover domain and service logic, IMO validation, and data validation.
- Test scenarios should include:
  - Valid and invalid IMO numbers
  - Duplicate IMO or name validation
  - Vessel measurements exceeding vessel type limits
  - Search functionality with different criteria

## Error Handling

- If required fields are missing or invalid, the API returns a 400 Bad Request with details.
- If IMO number format is invalid or check digit is incorrect, returns 400 Bad Request.
- If vessel type is not found, returns 404 Not Found.
- If IMO or name already exists, returns 409 Conflict.
- If vessel measurements exceed vessel type limits, returns 409 Conflict.

## Usage

This functionality ensures that vessel records are properly managed, supporting consistent operations and future scalability of the port system.
