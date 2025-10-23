# User Story 2.2.5 – Shipping Agent Organizations Management

## Overview

- **As a** Port Authority Officer
- **I want** to register new shipping agent organizations
- **So that** they can operate within the port’s digital system

## Description

This user story focuses on the management of **shipping agent organization** within the Port Management System.
The goal is to maintain an up-to-date record of shipping agent organizations operating within the port.

## Acceptance Criteria / Comments

- Each organization must have at least an identifier, legal and alternative names, an address, its tax number.

- Each organization must include at least one representative at the time of registration.

- Representatives must be registered with name, citizen ID, nationality, email, and phone number. Email and phone number are used for system notifications, including approval decisions and the authentication process.

- Organizations must be searchable by organization ID.

- The system must validate that legal name, alternative name, and tax number are unique across all organizations.

- Organizations must maintain at least one representative at all times.

## Dependencies/References

- This requirement is directly related to US 2.2.6 (Register/Update/Deactivate new Representative), since each representative must reference a valid organization.
- This requirement is indirectly related to US 2.2.2 (Register Vessel Record) since an Organization is a Vessel Owner/Operator.

## Analysis

![System Sequence Diagram](svg\SSD_UserStory_US2.2.5_Manage_Organizations.svg)

## Main API Endpoints

- `GET /api/organization` — List all organizations
- `GET /api/organization/{id}` — Get details of a specific organization by ID
- `POST /api/organization` — Create a new organization
- `PUT /api/organization/{id}` — Update an existing organization
- `PUT /api/organization/add-representative/{organizationId}/{representativeId}` — Add a representative to an organization
- `PUT /api/organization/remove-representative/{organizationId}/{representativeId}` — Remove a representative from an organization

## Organization Model

| Field            | Type   | Validation                                                                          |
| ---------------- | ------ | ----------------------------------------------------------------------------------- |
| Id               | string | Required, alphanumeric, max length 10                                               |
| LegalName        | string | Required, must be unique                                                            |
| AlternativeName  | string | Required, must be unique                                                            |
| Street           | string | Required, cannot be empty                                                           |
| City             | string | Required, cannot be empty                                                           |
| Country          | string | Required, cannot be empty                                                           |
| TaxNumber        | string | Required, must be unique                                                            |
| RepresentativeId | int    | Required at creation, must be valid Portuguese NIF (9 digits), must exist in system |
| Representatives  | array  | Must contain at least one representative                                            |

## Organization ID Format

- Must be alphanumeric (letters and numbers only)
- Maximum length: 10 characters
- Example: `ORG123`, `SHIP001`, `MARITIME`

## Representative ID Format (for Organization Creation)

- Must be a valid Portuguese NIF (Número de Identificação Fiscal)
- Exactly 9 digits with valid check digit
- Must reference an existing representative in the system
- The representative must not already be assigned to another organization
- Example: `123456789`

See US 2.2.6 for detailed NIF validation rules.

## Validation Rules

- All fields are required when creating or updating an organization.
- Id must be alphanumeric with a maximum length of 10 characters.
- LegalName, AlternativeName, and TaxNumber must be unique across all organizations.
- Address components (Street, City, Country) cannot be empty or whitespace.
- At least one representative must be assigned at the time of registration.
- RepresentativeId must be a valid Portuguese NIF (9 digits with correct check digit).
- Representative must exist in the system and not be already assigned to another organization.
- When removing a representative, the organization must maintain at least one representative.
- When adding a representative, the representative must not already be assigned to another organization.
- When adding or removing representatives, the representative must be identified by their CitizenId (NIF).

## Example Request (Create)

```
POST /api/organization
{
  "id": "GMS001",
  "legalName": "Global Maritime Shipping Ltd",
  "alternativeName": "GMS Logistics",
  "street": "123 Harbor Boulevard",
  "city": "Rotterdam",
  "country": "Netherlands",
  "taxNumber": "NL123456789B01",
  "representativeId": 123456789
}
```

## Example Response (Success)

```
201 Created
{
  "id": "GMS001",
  "legalName": "Global Maritime Shipping Ltd",
  "alternativeName": "GMS Logistics",
  "address": {
    "street": "123 Harbor Boulevard",
    "city": "Rotterdam",
    "country": "Netherlands"
  },
  "taxNumber": "NL123456789B01",
  "representatives": [
    {
      "citizenId": 123456789,
      "name": "John Smith",
      "nationality": "Dutch",
      "email": "john.smith@gmslogistics.com",
      "phoneNumber": "+31612345678",
      "status": "Active"
    }
  ]
}
```

## Example Request (Get All)

```
GET /api/organization
```

## Example Response (Get All)

```
200 OK
[
  {
    "id": "GMS001",
    "legalName": "Global Maritime Shipping Ltd",
    "alternativeName": "GMS Logistics",
    "address": {
      "street": "123 Harbor Boulevard",
      "city": "Rotterdam",
      "country": "Netherlands"
    },
    "taxNumber": "NL123456789B01",
    "representatives": [
      {
        "citizenId": 123456789,
        "name": "John Smith",
        "nationality": "Dutch",
        "email": "john.smith@gmslogistics.com",
        "phoneNumber": "+31612345678",
        "status": "Active"
      }
    ]
  }
]
```

## Example Request (Get by ID)

```
GET /api/organization/GMS001
```

## Example Response (Get by ID)

```
200 OK
{
  "id": "GMS001",
  "legalName": "Global Maritime Shipping Ltd",
  "alternativeName": "GMS Logistics",
  "address": {
    "street": "123 Harbor Boulevard",
    "city": "Rotterdam",
    "country": "Netherlands"
  },
  "taxNumber": "NL123456789B01",
  "representatives": [
    {
      "citizenId": 123456789,
      "name": "John Smith",
      "nationality": "Dutch",
      "email": "john.smith@gmslogistics.com",
      "phoneNumber": "+31612345678",
      "status": "Active"
    }
  ]
}
```

## Example Request (Update)

```
PUT /api/organization/GMS001
{
  "legalName": "Global Maritime Shipping Ltd",
  "alternativeName": "GMS International Logistics",
  "street": "456 Port Avenue",
  "city": "Rotterdam",
  "country": "Netherlands",
  "taxNumber": "NL123456789B01"
}
```

## Example Response (Update)

```
204 No Content
```

## Example Request (Add Representative)

```
PUT /api/organization/add-representative/GMS001/987654321
```

## Example Response (Add Representative)

```
204 No Content
```

## Example Request (Remove Representative)

```
PUT /api/organization/remove-representative/GMS001/987654321
```

## Example Response (Remove Representative)

```
204 No Content
```

## Architecture Overview

This feature is part of the Port Management System backend, implemented in ASP.NET Core and C#. The architecture follows a layered approach:

- **Web Application (Frontend):** Interacts with users (Port Authority Officers, Agents, Operators, Administrators).
- **API Application (Backend):** Handles business logic, including organization management via the `OrganizationController`.
- **Database (SQL Server):** Stores organization data and other domain entities.

See the C4 diagrams in the `C4/` folder for details:

- **Context Diagram:** Shows the main actors and systems involved.
- **Container Diagram:** Details the main containers (Web App, API, Database) and their interactions.
- **Component Diagram:** Focuses on the API and its controllers, including `OrganizationController`.

## Usage Flow

Typical usage flows for organization management:

1. **Create Organization:** Officer registers a representative first (if not existing), then creates an organization with required details and assigns at least one representative; API validates uniqueness of legal name, alternative name and tax number, checks representative availability, and stores in database.
2. **Update Organization:** Officer selects an organization, edits details, and submits; API validates and updates the record.
3. **Add Representative:** Officer assigns an additional representative to an organization; API validates representative availability and updates the relationship.
4. **Remove Representative:** Officer removes a representative from an organization; API validates that at least one representative remains and updates the relationship.
5. **List Organizations:** Officer or other users query organizations or list all with their representatives.

## Testing

- Functionality can be tested via API endpoints using tools like Postman or Scalar.
- Unit tests should cover domain and service logic, organization ID validation, and data validation.
- Test scenarios should include:
  - Valid and invalid organization data
  - Duplicate legal name, alternative name, or tax number validation
  - Representative assignment and removal
  - Ensuring at least one representative is maintained
  - Organization ID format validation (alphanumeric, max length 10)
  - Address validation (Street, City, Country)
  - Representative ID validation (valid Portuguese NIF)
  - Attempting to assign a representative already assigned to another organization
  - Attempting to remove the last representative from an organization
  - Creating organization with non-existent representative

## Error Handling

- If required fields are missing or invalid, the API returns a 400 Bad Request with details.
- If organization ID format is invalid (non-alphanumeric or exceeds 10 characters), returns 400 Bad Request.
- If representative ID format is invalid (not a valid Portuguese NIF), returns 400 Bad Request.
- If address components are empty or invalid, returns 400 Bad Request.
- If representative is not found, returns 404 Not Found.
- If organization is not found, returns 404 Not Found.
- If legal name, alternative name, or tax number already exists, returns 409 Conflict.
- If representative is already assigned to another organization, returns 409 Conflict.
- If attempting to remove the last representative from an organization, returns 409 Conflict.

## Usage

This functionality ensures that organizations are properly managed, supporting consistent operations and future scalability of the port system. Organizations serve as vessel owners/operators and manage representatives who interact with the port's digital system.
