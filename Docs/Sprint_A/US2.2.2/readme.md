# US 2.2.2 — Vessel Records Management

## 1. Context

A Port Authority Officer needs to manage individual vessel records within the port system by registering and maintaining detailed information about specific vessels that operate in or visit the port. Each vessel record contains unique identification (IMO number), operational details, and physical measurements.

This user story covers the process of **creating, updating, searching, and retrieving vessel records** by an authorized **Port Authority Officer**. Each vessel record must reference a valid vessel type (defined in US 2.2.1) and comply with international maritime standards, particularly the IMO numbering system. Vessel measurements must not exceed the constraints defined by their associated vessel type.

The system ensures that all vessel records have valid, unique IMO numbers with correct check digits, and that vessel dimensions are realistic and within the limits of their vessel type classification.

### 1.1 List of Issues

**Analysis:**

- Identify entities, value objects and validation rules for vessel record definition.
- Implement IMO number validation with check digit calculation algorithm.
- Define constraints for vessel measurements based on vessel type limits.
- Establish domain model following DDD principles.
- Define aggregate boundaries and business rules.

**Design:**

- Define service and repository API for CRUD operations and search functionality.
- Model the flows and components in C4+1 diagrams (4 levels with multiple views).
- Design domain model with proper encapsulation of business logic.
- Ensure validation logic is centralized in domain entities and value objects.
- Design IMO value object with format validation and check digit verification.

**Implementation:**

- Implement `VesselRecordService` with Create, Read, Update, and Search operations.
- Implement `VesselRecord` aggregate root with business logic and invariants.
- Implement value objects `Imo` (with check digit validation) and `VesselMeasurements` for encapsulation.
- Persist via `VesselRecordRepository` and `UnitOfWork`.
- Expose REST API endpoints via `VesselRecordController`.
- Implement cross-aggregate validation with VesselType.

**Test:**

- Validate create success with proper data.
- Validate all field requirements and constraints.
- Test IMO number format and check digit validation.
- Test vessel measurements vs. vessel type limits validation.
- Test realistic proportion validations (beam < length, draft < beam/2).
- Test search and filter functionality by IMO, name, and operator.
- Test duplicate IMO/name prevention.
- Test update operations with conflict detection.

---

## 2. Client Clarifications

- All vessel records must have unique IMO numbers that comply with the international IMO format (7 digits with valid check digit).
- Vessel names must be unique across all vessel records to prevent confusion.
- Vessel measurements (length, beam, draft) must not exceed the maximum values defined in the associated vessel type.
- Vessel types must exist in the system before vessels can be registered (US 2.2.1 dependency).

---

## 3. Requirements

**As a** Port Authority Officer  
**I want** to register and update vessel records  
**So that** valid vessels can be referenced in visit notifications.

### Acceptance Criteria

- Each vessel record must include key attributes: IMO number, vessel name, vessel type, owner name, operator name, and measurements (length, beam, draft).
- The system must validate that the IMO number follows the official format (7 digits with valid check digit), otherwise reject it.
- Vessel records must be searchable by IMO number, name, or operator.
- Vessel record measurements (length, beam, draft) must not exceed the maximum allowed by the vessel type.
- The system must prevent duplicate vessel records with the same IMO number or name.
- The system must validate realistic vessel proportions (beam < length, draft < beam/2).
- All validation errors must return clear, actionable error messages.

### Dependencies / References

- **US 2.2.1 – Vessel Types Management:** Each vessel must reference a valid vessel type; vessel type must exist before vessel registration.
- **US 2.2.8 – Vessel Visit Notifications:** Vessel records are referenced when creating visit notifications.
- **System Description, Section 3.1.3 (Vessels):** Defines the importance of vessel categories in determining operational constraints such as dock size, crane requirements, and cargo capacity.
- **IMO Ship Identification Number Scheme:** International standard for unique vessel identification.

---

## 4. Analysis

### 4.1 Domain Model

**Entities:**

- `VesselRecord` (Aggregate Root) - Manages individual vessel information with operational details and physical measurements.

**Value Objects:**

- `Imo` - Strongly-typed identifier for vessels with IMO format validation and check digit calculation.
- `VesselMeasurements` - Encapsulates physical measurements (length, beam, draft) with realistic proportion validation.
- `VesselTypeId` - Reference to the associated vessel type.

**Services:**

- `VesselRecordService` (Application Layer) - Orchestrates use cases and validates business rules including cross-aggregate references.
- `IVesselRecordService` - Service interface.

**Repositories:**

- `IVesselRecordRepository` (Domain Layer) - Persistence contract.
- `VesselRecordRepository` (Infrastructure Layer) - EF Core implementation with search functionality.

**DTOs:**

- `CreateVesselRecordDto` - Input for creating vessel records.
- `UpdateVesselRecordDto` - Input for updating vessel records.
- `VesselRecordDto` - Output representation of vessel records with embedded vessel type information.
- `VesselTypeDto` - Embedded vessel type details in responses.

**Persistence:**

- `ApplicationDbContext` - EF Core DbContext with DbSet for VesselRecords.
- `UnitOfWork` - Manages database transactions.

### 4.2 Business Rules

**Domain-Level Validations (enforced by aggregate):**

1. `ImoNumber` (as Id) is mandatory and must follow IMO format with valid check digit.
2. `Name` is mandatory and cannot be empty or whitespace.
3. `VesselTypeId` is mandatory and must reference an existing vessel type.
4. `VesselOwner` and `VesselOperator` are mandatory.
5. `Measurements` (Length, Beam, Draft) must all be positive numbers (in meters).
6. **Realistic maritime proportions (enforced by VesselMeasurements value object):**
   - `Beam` must be less than `Length` (beam >= length is unrealistic)
   - `Draft` must be less than `Beam / 2` (draft >= beam/2 is unrealistic)
7. Measurements are immutable value objects; changes require creating new instances.

**Service-Level Validations:**

- When creating a vessel record, the system must check that no existing vessel has the same `ImoNumber` or `Name`.
- When updating a vessel record, the system must check that no other vessel (excluding the current one) has the same `Name`.
- `VesselTypeId` must reference an existing vessel type in the system; if not found, throw NotFoundHttpException.
- Vessel measurements (Length, Beam, Draft) must not exceed the maximum values defined in the associated vessel type:
  - `vesselRecord.Length <= vesselType.Measurements.Length`
  - `vesselRecord.Beam <= vesselType.Measurements.Beam`
  - `vesselRecord.Draft <= vesselType.Measurements.Draft`
- Search queries are case-insensitive and match partial strings in `ImoNumber`, `Name`, and `VesselOperator` fields.

**IMO Number Validation Rules:**

- Must follow format: "IMO " + 7 digits (e.g., "IMO 1234567")
- The last digit is a check digit calculated using weighted sum algorithm:
  - Multiply each of the first 6 digits by their position weight (7, 6, 5, 4, 3, 2)
  - Sum all products
  - Take modulo 10 of the sum to get the check digit
- Example: For base number 123456:
  - (1×7) + (2×6) + (3×5) + (4×4) + (5×3) + (6×2) = 7 + 12 + 15 + 16 + 15 + 12 = 77
  - 77 % 10 = 7 → Valid IMO: "IMO 1234567"

---

## 5. Design

### 5.1 Realization

The implementation follows a layered DDD architecture:

**VesselRecordController** (WebApi)  
↓ calls  
**VesselRecordService** (Application)  
↓ uses  
**VesselRecordRepository** (Infrastructure)  
**VesselTypeRepository** (Infrastructure) - for cross-aggregate validation  
↓ persists  
**VesselRecord Aggregate** (Domain)  
↓ stored in  
**ApplicationDbContext** + **UnitOfWork** (Infrastructure)

### 5.2 Architecture Overview

This feature belongs to the **Port Management System backend**, implemented in ASP.NET Core and C#. The architecture follows **Domain-Driven Design (DDD)** principles with a layered approach:

- **Domain Layer:** Contains the `VesselRecord` aggregate root with encapsulated business logic, value objects (`Imo`, `VesselMeasurements`), and the repository interface (`IVesselRecordRepository`).
- **Application Layer:** `VesselRecordService` orchestrates use cases, validates cross-aggregate references (vessel type), and maps between domain models and DTOs.
- **Infrastructure Layer:** `VesselRecordRepository` handles persistence using Entity Framework Core with eager loading of vessel type information.
- **API Layer:** `VesselRecordController` exposes RESTful endpoints for vessel record management.

### 5.3 C4+1 Model Documentation

The system architecture is documented using the **C4+1 model** across 4 levels of abstraction, each with multiple views:

#### **Level 1 - Context (System Level)**

High-level view showing the system as a black box and its interactions with external actors.

- **Logical View:** `Docs/Sprint_A/US2.2.2/level-1/logical-view/svg/components.svg`  
  Shows the Port Management System and its relationship with external systems and actors (Port Authority Officer).

- **Scenario View:** `Docs/Sprint_A/US2.2.2/level-1/scenario-view/svg/use-case.svg`  
  Shows use cases: Create Vessel Record, Update Vessel Record, Search Vessel Records.

- **Process View:**
  - Create: `Docs/Sprint_A/US2.2.2/level-1/process-view/svg/ssd-create.svg`
  - Update: `Docs/Sprint_A/US2.2.2/level-1/process-view/svg/ssd-update.svg`
  - Search: `Docs/Sprint_A/US2.2.2/level-1/process-view/svg/ssd-search.svg`

#### **Level 2 - Container (Application Level)**

Shows the main containers (applications) and their technologies.

- **Logical View:** `Docs/Sprint_A/US2.2.2/level-2/logical-view/svg/components.svg`  
  Shows Web Application, API Application, and Database containers.

- **Implementation View:** `Docs/Sprint_A/US2.2.2/level-2/implementation-view/svg/packages.svg`  
  Shows package structure: Domain, Application, Infrastructure, WebApi.

- **Scenario View:** `Docs/Sprint_A/US2.2.2/level-2/scenario-view/svg/use-case.svg`  
  Shows use cases organized by container.

- **Process View:**
  - Create: `Docs/Sprint_A/US2.2.2/level-2/process-view/svg/ssd-create.svg`
  - Update: `Docs/Sprint_A/US2.2.2/level-2/process-view/svg/ssd-update.svg`
  - Search: `Docs/Sprint_A/US2.2.2/level-2/process-view/svg/ssd-search.svg`

#### **Level 3 - Component (Module Level)**

Shows the main components within each container.

- **Logical View:** `Docs/Sprint_A/US2.2.2/level-3/logical-view/svg/components.svg`  
  Shows VesselRecordController, VesselRecordService, VesselRecordRepository, VesselTypeRepository, and Domain components.

- **Implementation View:** `Docs/Sprint_A/US2.2.2/level-3/implementation-view/svg/packages.svg`  
  Shows packages with main classes: VesselRecord, Imo, VesselMeasurements, VesselType.

- **Physical View:** `Docs/Sprint_A/US2.2.2/level-3/physical-view/svg/deployment.svg`  
  Shows deployment on Web Server, Application Server, and Database Server.

- **Process View:**
  - Create: `Docs/Sprint_A/US2.2.2/level-3/process-view/svg/ssd-create.svg`
  - Update: `Docs/Sprint_A/US2.2.2/level-3/process-view/svg/ssd-update.svg`
  - Search: `Docs/Sprint_A/US2.2.2/level-3/process-view/svg/ssd-search.svg`

#### **Level 4 - Code (Class Level)**

Shows detailed class structure with attributes, methods, and relationships.

- **Logical View:** `Docs/Sprint_A/US2.2.2/level-4/logical-view/svg/components.svg`  
  Shows detailed component diagram with responsibilities.

- **Implementation View:** `Docs/Sprint_A/US2.2.2/level-4/implementation-view/svg/classes.svg`  
  Shows complete class diagram with all attributes, methods, and relationships:

  - `VesselRecord` aggregate root with Update method
  - `Imo` value object with IMO format validation and check digit calculation
  - `VesselMeasurements` value object (Length, Beam, Draft)
  - `VesselRecordService` with CRUD operations and vessel type validation
  - `VesselRecordRepository` with search functionality
  - `VesselRecordController` REST endpoints
  - Relationship with `VesselType` aggregate

- **Physical View:** `Docs/Sprint_A/US2.2.2/level-4/physical-view/svg/deployment.svg`  
  Shows detailed infrastructure with DLLs (WebApi.dll, Application.dll, Infrastructure.dll, Domain.dll) and database tables.

- **Process View:**
  - Create: `Docs/Sprint_A/US2.2.2/level-4/process-view/svg/sd-create.svg`
  - Update: `Docs/Sprint_A/US2.2.2/level-4/process-view/svg/sd-update.svg`
  - Search: `Docs/Sprint_A/US2.2.2/level-4/process-view/svg/sd-search.svg`

### 5.4 Applied Patterns

- **DDD Aggregate Pattern:** `VesselRecord` is the aggregate root that ensures consistency and enforces invariants.
- **Repository Pattern:** Abstracts data persistence with `IVesselRecordRepository`.
- **Unit of Work Pattern:** Manages database transactions and ensures atomicity.
- **Value Object Pattern:** Encapsulates validation logic and immutability (`Imo`, `VesselMeasurements`).
- **DTO Pattern:** Separates API contracts from domain models.
- **Service Layer Pattern:** Orchestrates business operations and cross-aggregate validations.
- **Dependency Injection:** Loose coupling between layers.
- **Strongly-Typed IDs:** `Imo` provides type safety, IMO format validation, and prevents primitive obsession.
- **Eager Loading:** Repository uses `.Include()` to load related VesselType entities to avoid N+1 query problems.

### 5.5 Data Model

#### Vessel Record (VesselRecord)

| Field            | Type                              | Validation & Comments                                                                         |
| ---------------- | --------------------------------- | --------------------------------------------------------------------------------------------- |
| `Id`             | Imo (string)                      | Auto-set from ImoNumber; strongly-typed identifier with IMO format validation and check digit |
| `Name`           | string                            | Required; must not be empty or whitespace; must be unique                                     |
| `VesselTypeId`   | VesselTypeId (int)                | Required; must reference an existing vessel type                                              |
| `VesselType`     | VesselType (navigation)           | Eager-loaded; provides vessel type details for validation and display                         |
| `VesselOwner`    | string                            | Required; owner company/entity name                                                           |
| `VesselOperator` | string                            | Required; operator company/entity name                                                        |
| `Measurements`   | VesselMeasurements (Value Object) | Required; encapsulates Length, Beam, Draft; must not exceed vessel type limits                |

#### IMO Number (Value Object)

| Field        | Type   | Validation & Comments                                           |
| ------------ | ------ | --------------------------------------------------------------- |
| `Number`     | int    | Required; must be exactly 6 digits (100000-999999)              |
| `CheckDigit` | int    | Auto-calculated; last digit derived from weighted sum algorithm |
| `Value`      | string | Formatted as "IMO {Number}{CheckDigit}" (e.g., "IMO 1234567")   |

**IMO Check Digit Algorithm:**

```
For base number 123456:
  (1×7) + (2×6) + (3×5) + (4×4) + (5×3) + (6×2) = 77
  77 % 10 = 7
  Result: "IMO 1234567"
```

#### Vessel Measurements (Value Object)

| Field    | Type   | Validation & Comments                                                                                                   |
| -------- | ------ | ----------------------------------------------------------------------------------------------------------------------- |
| `Length` | double | Required; must be positive (> 0); must not exceed vessel type's max length; measured in meters                          |
| `Beam`   | double | Required; must be positive (> 0); must be less than Length; must not exceed vessel type's max beam; measured in meters  |
| `Draft`  | double | Required; must be positive (> 0); must be less than Beam/2; must not exceed vessel type's max draft; measured in meters |

### 5.6 API Endpoints

| Method | Endpoint                                            | Description                                                                                 |
| ------ | --------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `GET`  | `/api/vessel-record`                                | List all vessel records with embedded vessel type information                               |
| `GET`  | `/api/vessel-record/{imo}`                          | Retrieve a specific vessel record by IMO number (e.g., "IMO 1234567")                       |
| `GET`  | `/api/vessel-record/search?imoOrNameOrOperator=...` | Search and filter vessel records by IMO, name, or operator (case-insensitive partial match) |
| `POST` | `/api/vessel-record`                                | Create a new vessel record                                                                  |
| `PUT`  | `/api/vessel-record/{imo}`                          | Update an existing vessel record                                                            |

### 5.7 Example Request (Create)

```json
POST /api/vessel-record
{
  "imoNumber": 123456,
  "name": "Pacific Carrier",
  "vesselTypeId": 1,
  "ownerName": "Ocean Shipping Ltd",
  "operatorName": "Global Maritime Corp",
  "length": 300.0,
  "beam": 45.0,
  "draft": 15.0
}
```

**Note:** The system automatically calculates the check digit (7) and formats as "IMO 1234567".

### 5.8 Example Response (Create Success)

```json
201 Created
Location: /api/vessel-record/IMO 1234567
{
  "imoNumber": "IMO 1234567",
  "name": "Pacific Carrier",
  "ownerName": "Ocean Shipping Ltd",
  "operatorName": "Global Maritime Corp",
  "length": 300.0,
  "beam": 45.0,
  "draft": 15.0,
  "vesselType": {
    "name": "Container Ship",
    "description": "Vessel designed to carry containers.",
    "capacity": 5000,
    "maxNumberOfRows": 20,
    "maxNumberOfBays": 10,
    "maxNumberOfTiers": 8
  }
}
```

### 5.9 Example Request (Get All)

```json
GET /api/vessel-record
```

### 5.10 Example Response (Get All)

```json
200 OK
[
  {
    "imoNumber": "IMO 1234567",
    "name": "Pacific Carrier",
    "ownerName": "Ocean Shipping Ltd",
    "operatorName": "Global Maritime Corp",
    "length": 300.0,
    "beam": 45.0,
    "draft": 15.0,
    "vesselType": {
      "name": "Container Ship",
      "description": "Vessel designed to carry containers.",
      "capacity": 5000,
      "maxNumberOfRows": 20,
      "maxNumberOfBays": 10,
      "maxNumberOfTiers": 8
    }
  },
  {
    "imoNumber": "IMO 9876543",
    "name": "Atlantic Express",
    "ownerName": "Maritime Holdings Inc",
    "operatorName": "Express Shipping Co",
    "length": 250.0,
    "beam": 40.0,
    "draft": 12.0,
    "vesselType": {
      "name": "Bulk Carrier",
      "description": "Vessel designed to carry bulk cargo.",
      "capacity": 3000,
      "maxNumberOfRows": 15,
      "maxNumberOfBays": 8,
      "maxNumberOfTiers": 6
    }
  }
]
```

### 5.11 Example Request (Get by IMO)

```json
GET /api/vessel-record/IMO 1234567
```

### 5.12 Example Response (Get by IMO)

```json
200 OK
{
  "imoNumber": "IMO 1234567",
  "name": "Pacific Carrier",
  "ownerName": "Ocean Shipping Ltd",
  "operatorName": "Global Maritime Corp",
  "length": 300.0,
  "beam": 45.0,
  "draft": 15.0,
  "vesselType": {
    "name": "Container Ship",
    "description": "Vessel designed to carry containers.",
    "capacity": 5000,
    "maxNumberOfRows": 20,
    "maxNumberOfBays": 10,
    "maxNumberOfTiers": 8
  }
}
```

### 5.13 Example Request (Search)

```json
GET /api/vessel-record/search?imoOrNameOrOperator=pacific
```

### 5.14 Example Response (Search)

```json
200 OK
[
  {
    "imoNumber": "IMO 1234567",
    "name": "Pacific Carrier",
    "ownerName": "Ocean Shipping Ltd",
    "operatorName": "Global Maritime Corp",
    "length": 300.0,
    "beam": 45.0,
    "draft": 15.0,
    "vesselType": {
      "name": "Container Ship",
      "description": "Vessel designed to carry containers.",
      "capacity": 5000,
      "maxNumberOfRows": 20,
      "maxNumberOfBays": 10,
      "maxNumberOfTiers": 8
    }
  }
]
```

### 5.15 Example Request (Update)

```json
PUT /api/vessel-record/IMO 1234567
{
  "name": "Pacific Carrier II",
  "vesselTypeId": 1,
  "ownerName": "Ocean Shipping Ltd",
  "operatorName": "Global Maritime Corp",
  "length": 310.0,
  "beam": 46.0,
  "draft": 16.0
}
```

### 5.16 Example Response (Update Success)

```json
204 No Content
```

### 5.17 Error Handling

- Missing or invalid required fields → `400 Bad Request`.
- Invalid IMO number format → `400 Bad Request` with message: "Invalid IMO format: must start with 'IMO '".
- IMO number with incorrect check digit → `400 Bad Request` with message: "Invalid IMO check digit".
- IMO number not 6 digits → `400 Bad Request` with message: "IMO number must have exactly 6 digits".
- Vessel measurements exceed vessel type limits → `409 Conflict` with message: "Vessel measurements exceed the maximum allowed for the selected vessel type".
- Invalid proportions (beam >= length) → `400 Bad Request` with message: "Beam cannot be greater than length."
- Invalid proportions (draft >= beam/2) → `400 Bad Request` with message: "Draft is unrealistically large compared to beam."
- Duplicate IMO or name → `409 Conflict` with message: "Vessel record with the same IMO Number or name already exists".
- Non-existent vessel type → `404 Not Found` with message: "Vessel type not found".
- Non-existent vessel record (for update/get) → `404 Not Found` with message: "Vessel Record not found".

**Example Error Response (Invalid IMO Check Digit):**

```json
400 Bad Request
{
  "error": "Invalid IMO check digit"
}
```

**Example Error Response (Measurements Exceed Limits):**

```json
409 Conflict
{
  "error": "Vessel measurements exceed the maximum allowed for the selected vessel type"
}
```

**Example Error Response (Duplicate Name):**

```json
409 Conflict
{
  "error": "Vessel record with the same IMO Number or name already exists"
}
```

### 5.18 Acceptance Tests

| Test | Description                                               | Criteria                                                         |
| ---- | --------------------------------------------------------- | ---------------------------------------------------------------- |
| T1   | Create vessel record with valid data                      | Returns VesselRecordDto with calculated IMO, HTTP 201 Created    |
| T2   | Create with invalid IMO number (wrong format)             | Throws `ArgumentException`, HTTP 400 Bad Request                 |
| T3   | Create with invalid IMO check digit                       | Throws `ArgumentException`, HTTP 400 Bad Request                 |
| T4   | Create with missing name                                  | Throws `ArgumentException`, HTTP 400 Bad Request                 |
| T5   | Create with non-existent vessel type                      | Throws `NotFoundHttpException`, HTTP 404 Not Found               |
| T6   | Create with measurements exceeding vessel type limits     | Throws `ConflictHttpException`, HTTP 409 Conflict                |
| T7   | Create with negative measurements                         | Throws `ArgumentException`, HTTP 400 Bad Request                 |
| T8   | Create with beam >= length                                | Throws `ArgumentException`, HTTP 400 Bad Request                 |
| T9   | Create with draft >= beam/2                               | Throws `ArgumentException`, HTTP 400 Bad Request                 |
| T10  | Create with duplicate IMO                                 | Throws `ConflictHttpException`, HTTP 409 Conflict                |
| T11  | Create with duplicate name                                | Throws `ConflictHttpException`, HTTP 409 Conflict                |
| T12  | Get all vessel records                                    | Returns List<VesselRecordDto> with vessel type info, HTTP 200 OK |
| T13  | Get vessel record by valid IMO                            | Returns VesselRecordDto, HTTP 200 OK                             |
| T14  | Get vessel record by non-existent IMO                     | Throws `NotFoundHttpException`, HTTP 404 Not Found               |
| T15  | Search with matching IMO term                             | Returns filtered List<VesselRecordDto>, HTTP 200 OK              |
| T16  | Search with matching name term                            | Returns filtered List<VesselRecordDto>, HTTP 200 OK              |
| T17  | Search with matching operator term                        | Returns filtered List<VesselRecordDto>, HTTP 200 OK              |
| T18  | Search with no matches                                    | Returns empty list, HTTP 200 OK                                  |
| T19  | Update with valid data                                    | Returns VesselRecordDto, HTTP 204 No Content                     |
| T20  | Update non-existent vessel record                         | Throws `NotFoundHttpException`, HTTP 404 Not Found               |
| T21  | Update with duplicate name (different record)             | Throws `ConflictHttpException`, HTTP 409 Conflict                |
| T22  | Update with measurements exceeding new vessel type limits | Throws `ConflictHttpException`, HTTP 409 Conflict                |

---

## 6. Implementation

The implementation follows the design specified in the C4+1 diagrams. Key components:

- **Domain Layer:**

  - `VesselRecord.cs` - Aggregate root with business logic and validation
  - `Imo.cs` - Strongly-typed identifier with IMO format validation and check digit calculation
  - `VesselMeasurements.cs` - Value object for physical measurements with proportion validation
  - `IVesselRecordRepository.cs` - Repository interface

- **Application Layer:**

  - `VesselRecordService.cs` - Application service orchestrating use cases with cross-aggregate validation
  - `IVesselRecordService.cs` - Service interface
  - DTOs: `CreateVesselRecordDto.cs`, `UpdateVesselRecordDto.cs`, `VesselRecordDto.cs`, `VesselTypeDto.cs`

- **Infrastructure Layer:**

  - `VesselRecordRepository.cs` - EF Core repository implementation with search functionality and eager loading
  - `ApplicationDbContext.cs` - DbContext with DbSet for VesselRecords
  - `UnitOfWork.cs` - Transaction management

- **WebApi Layer:**
  - `VesselRecordController.cs` - REST API controller with CRUD and search endpoints

### 6.1 Key Implementation Details

**VesselRecord Aggregate:**

- Encapsulates all validation logic in the `Update` method.
- Uses `Imo` as the entity identifier (Id) instead of traditional integer or GUID.
- Uses `VesselMeasurements` value object to ensure immutability and encapsulation.
- Maintains navigation property to `VesselType` for eager loading.
- Protected parameterless constructor for EF Core.

**Imo Value Object:**

- Validates IMO format: "IMO " prefix + 7 digits.
- Implements check digit calculation using weighted sum algorithm.
- Provides static `FromString` method for parsing IMO strings.
- Ensures only 6-digit base numbers are accepted (100000-999999).
- Automatically appends check digit to form complete IMO number.

**VesselMeasurements Value Object:**

- Validates that all measurements are positive.
- Ensures realistic maritime proportions (beam < length, draft < beam/2).
- Immutable after creation.
- Reused from VesselType implementation.

**VesselRecordService:**

- Validates cross-aggregate reference: ensures vessel type exists before creating/updating vessel.
- Compares vessel measurements against vessel type limits.
- Handles duplicate detection before create/update (IMO and name uniqueness).
- Maps between DTOs and domain models.
- Coordinates with repositories and unit of work.
- Includes vessel type information in response DTOs for complete context.

**VesselRecordRepository:**

- Implements search with case-insensitive partial matching on IMO, name, and operator.
- Uses eager loading (`.Include(v => v.VesselType)`) to avoid N+1 query problems.
- Overrides `ApplyIncludes` to consistently load vessel type information.
- Provides methods to check for duplicate IMO/name.
- Uses EF Core for data access.

---

## 7. Integration/Demonstration

### Usage Flow

1. **Create Vessel Record:** Port Authority Officer fills in vessel record details including 6-digit IMO base number, name, vessel type, owner, operator, and measurements; API validates IMO format, calculates check digit, validates vessel type exists, checks measurements don't exceed vessel type limits, and stores in database.
2. **List Vessel Records:** Officer or other users query all vessel records to view registered vessels with their vessel type information.
3. **Search Vessel Records:** Officer searches for specific vessels by IMO number, name, or operator using partial matching.
4. **Get Vessel Record Details:** Officer retrieves full details of a specific vessel by IMO number.
5. **Update Vessel Record:** Officer selects a vessel record, edits details (potentially changing vessel type), and submits; API validates vessel type exists, checks measurements against new type limits, checks for name conflicts, and updates the record.
6. **Reference in Vessel Visit Notifications:** When creating a vessel visit notification (US 2.2.8), the system references an existing vessel record by IMO.

### Testing

- Functionality can be tested via API endpoints using tools like **Postman**, **Swagger/Scalar**, or **curl**.
- Unit tests cover:
  - IMO check digit calculation algorithm
  - IMO format validation (various invalid formats)
  - Domain entity validation logic
  - Value object constraints
  - Service layer business rules (cross-aggregate validation)
  - Measurements vs. vessel type limits validation
  - Repository search functionality
- Integration tests verify:
  - End-to-end API workflows
  - Database persistence
  - Transaction handling
  - Eager loading of vessel type information

This functionality ensures that vessel records are properly managed, providing accurate vessel information for visit notifications and supporting consistent operations across the port management system.

---

## 8. Observations

- The IMO number check digit algorithm follows the international standard for vessel identification.
- Future enhancements may include vessel flag state, build year, and additional classification details.
- Vessel record updates do not cascade to existing vessel visit notifications; this maintains historical accuracy.
- Physical measurements must comply with both VesselMeasurements constraints (realistic proportions) and VesselType limits (operational constraints).
- The system prevents orphaned vessel records by requiring a valid vessel type reference before creation.
