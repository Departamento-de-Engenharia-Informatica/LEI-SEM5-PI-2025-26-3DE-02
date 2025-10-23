# User Story 2.2.6 – Representatives Management

## Overview

- **As a** Port Authority Officer
- **I want** to register and manage representatives of a shipping agent organization (create, update, deactivate)
- **So that** the right individuals are authorized to interact with the system on behalf of their organization.

## Description

This user story focuses on the management of **Representatives of a shipping agent organization** within the Port Management System.
The goal is to maintain an up-to-date record of representatives who can interact with the system on behalf of their organizations.

## Acceptance Criteria / Comments

- Each representative must be associated with exactly one shipping agent organization (optional at creation, but required for organization operations).

- Required representative details include name, citizen ID, nationality, email, and phone number.

- Citizen ID must be a valid Portuguese NIF (9 digits with valid check digit).

- Email and phone number must be unique across all representatives.

- Representatives can be activated or deactivated.

- Citizen ID can be changed if needed (creates a new representative with the new ID).

## Dependencies/References

- This requirement is directly related to US 2.2.5 (Register new shipping agent organizations), since each representative must reference a valid organization.

## Analysis

![System Sequence Diagram](svg\SSD_UserStory_US2.2.6_Manage_Representatives.svg)

## Main API Endpoints

- `GET /api/representative` — List all representatives
- `GET /api/representative/{id}` — Get details of a specific representative by Citizen ID
- `POST /api/representative` — Create a new representative
- `PUT /api/representative/{id}` — Update an existing representative
- `PUT /api/representative/change-citizenId/{currentId}/{newId}` — Change the citizen ID of a representative
- `PATCH /api/representative/deactivate/{id}` — Deactivate a representative
- `PATCH /api/representative/activate/{id}` — Activate a representative

## Representative Model

| Field                       | Type   | Validation                                                         |
| --------------------------- | ------ | ------------------------------------------------------------------ |
| CitizenId                   | int    | Required, must be valid Portuguese NIF (9 digits with check digit) |
| Name                        | string | Required, cannot be empty                                          |
| Nationality                 | string | Required, cannot be empty                                          |
| Email                       | string | Required, must be valid email format, must be unique               |
| Phone                       | string | Required, must be valid phone format (9-15 digits), must be unique |
| ShippingAgentOrganizationId | string | Optional, must reference an existing organization if provided      |
| Status                      | enum   | Active or Inactive (default: Active)                               |

## Portuguese NIF (Citizen ID) Validation

The Citizen ID must be a valid Portuguese NIF (Número de Identificação Fiscal):

- Exactly 9 digits
- First digit must be 1, 2, 3, 5, 6, 8, or 9
- Last digit is a check digit calculated using a weighted sum algorithm
- Example valid NIF: `123456789`

**Check Digit Algorithm:**

1. Multiply each of the first 8 digits by (9 - position)
2. Sum all the results
3. Calculate: `checkDigit = 11 - (sum % 11)`
4. If checkDigit >= 10, then checkDigit = 0
5. The 9th digit must match the calculated check digit

## Email and Phone Format

- **Email:** Must match the pattern `[username]@[domain].[extension]`
  - Example: `john.smith@gmslogistics.com`
- **Phone:** Must contain 9-15 digits, optionally starting with `+`
  - Examples: `+351912345678`, `912345678`, `+31612345678`

## Representative Status

- **Active:** Representative can interact with the system
- **Inactive:** Representative is deactivated and cannot interact with the system

## Validation Rules

- All fields except ShippingAgentOrganizationId and Status are required when creating a representative.
- CitizenId must be a valid Portuguese NIF with correct check digit.
- CitizenId must be unique across all representatives.
- Email must be unique across all representatives.
- Phone number must be unique across all representatives.
- Email must follow valid email format.
- Phone must contain 9-15 digits (with optional + prefix).
- ShippingAgentOrganizationId, if provided, must reference an existing organization.
- Status defaults to Active when creating a new representative.
- Cannot deactivate a representative that is already inactive.
- Cannot activate a representative that is already active.
- When changing Citizen ID, the new ID must not already exist in the system.

## Example Request (Create - Without Organization)

```
POST /api/representative
{
  "citizenId": 123456789,
  "name": "John Smith",
  "nationality": "Portuguese",
  "email": "john.smith@example.com",
  "phone": "+351912345678",
  "shippingAgentOrganizationId": null
}
```

## Example Request (Create - With Organization)

```
POST /api/representative
{
  "citizenId": 123456789,
  "name": "John Smith",
  "nationality": "Portuguese",
  "email": "john.smith@example.com",
  "phone": "+351912345678",
  "shippingAgentOrganizationId": "GMS001"
}
```

## Example Response (Success)

```
201 Created
{
  "citizenId": 123456789,
  "name": "John Smith",
  "nationality": "Portuguese",
  "email": "john.smith@example.com",
  "phoneNumber": "+351912345678",
  "shippingAgentOrganizationId": "GMS001",
  "organizationLegalName": "Global Maritime Shipping Ltd",
  "status": "Active"
}
```

## Example Request (Get All)

```
GET /api/representative
```

## Example Response (Get All)

```
200 OK
[
  {
    "citizenId": 123456789,
    "name": "John Smith",
    "nationality": "Portuguese",
    "email": "john.smith@example.com",
    "phoneNumber": "+351912345678",
    "shippingAgentOrganizationId": "GMS001",
    "organizationLegalName": "Global Maritime Shipping Ltd",
    "status": "Active"
  },
  {
    "citizenId": 987654321,
    "name": "Jane Doe",
    "nationality": "Dutch",
    "email": "jane.doe@example.com",
    "phoneNumber": "+31612345678",
    "shippingAgentOrganizationId": null,
    "organizationLegalName": null,
    "status": "Active"
  }
]
```

## Example Request (Get by ID)

```
GET /api/representative/123456789
```

## Example Response (Get by ID)

```
200 OK
{
  "citizenId": 123456789,
  "name": "John Smith",
  "nationality": "Portuguese",
  "email": "john.smith@example.com",
  "phoneNumber": "+351912345678",
  "shippingAgentOrganizationId": "GMS001",
  "organizationLegalName": "Global Maritime Shipping Ltd",
  "status": "Active"
}
```

## Example Request (Update)

```
PUT /api/representative/123456789
{
  "name": "John Smith Jr.",
  "nationality": "Portuguese",
  "email": "john.smith.jr@example.com",
  "phone": "+351912345679"
}
```

## Example Response (Update)

```
204 No Content
```

## Example Request (Change Citizen ID)

```
PUT /api/representative/change-citizenId/123456789/987654320
```

## Example Response (Change Citizen ID)

```
204 No Content
```

## Example Request (Deactivate)

```
PATCH /api/representative/deactivate/123456789
```

## Example Response (Deactivate)

```
204 No Content
```

## Example Request (Activate)

```
PATCH /api/representative/activate/123456789
```

## Example Response (Activate)

```
204 No Content
```

## Architecture Overview

This feature is part of the Port Management System backend, implemented in ASP.NET Core and C#. The architecture follows a layered approach:

- **Web Application (Frontend):** Interacts with users (Port Authority Officers, Agents, Operators, Administrators).
- **API Application (Backend):** Handles business logic, including representative management via the `RepresentativeController`.
- **Database (SQL Server):** Stores representative data and other domain entities.

See the C4 diagrams in the `C4/` folder for details:

- **Context Diagram:** Shows the main actors and systems involved.
- **Container Diagram:** Details the main containers (Web App, API, Database) and their interactions.
- **Component Diagram:** Focuses on the API and its controllers, including `RepresentativeController`.

## Usage Flow

Typical usage flows for representative management:

1. **Create Representative (Independent):** Officer creates a representative without assigning to an organization; API validates NIF, email uniqueness, phone uniqueness, and stores in database with Active status.
2. **Create Representative (With Organization):** Officer creates a representative and assigns to an existing organization; API validates NIF, checks organization exists, validates uniqueness, and stores in database.
3. **Update Representative:** Officer selects a representative, edits details (name, nationality, email, phone), and submits; API validates and updates the record.
4. **Change Citizen ID:** Officer changes the NIF of a representative (e.g., due to error correction); API validates new NIF, ensures it doesn't exist, removes old representative, creates new one with same data but new ID.
5. **Deactivate Representative:** Officer deactivates a representative who should no longer access the system; API updates status to Inactive.
6. **Activate Representative:** Officer reactivates a previously deactivated representative; API updates status to Active.
7. **Assign to Organization:** Through organization management (US 2.2.5), a representative can be assigned to an organization.
8. **List Representatives:** Officer or other users query representatives or list all with their organization information.

## Testing

- Functionality can be tested via API endpoints using tools like Postman or Scalar.
- Unit tests should cover domain and service logic, NIF validation, and data validation.
- Test scenarios should include:
  - Valid and invalid Portuguese NIF numbers
  - NIF check digit validation algorithm
  - Duplicate CitizenId, email, or phone number validation
  - Email format validation
  - Phone format validation
  - Representative status transitions (Active ↔ Inactive)
  - Citizen ID change operations
  - Representative with and without organization assignment
  - Attempting to deactivate already inactive representative
  - Attempting to activate already active representative

## Error Handling

- If required fields are missing or invalid, the API returns a 400 Bad Request with details.
- If Citizen ID format is invalid or check digit is incorrect, returns 400 Bad Request.
- If email or phone format is invalid, returns 400 Bad Request.
- If representative is not found, returns 404 Not Found.
- If organization is not found (when provided), returns 404 Not Found.
- If CitizenId, email, or phone already exists, returns 409 Conflict.
- If attempting to change to a CitizenId that already exists, returns 409 Conflict.
- If attempting to deactivate an already inactive representative, returns 409 Conflict.
- If attempting to activate an already active representative, returns 409 Conflict.

## Usage

This functionality ensures that representatives are properly managed, supporting consistent operations and future scalability of the port system. Representatives serve as authorized contacts for shipping agent organizations and can interact with the system on behalf of their organizations.
