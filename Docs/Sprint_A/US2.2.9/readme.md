# User Story 2.2.9 – Update and Complete Vessel Visit Notifications

## 1. Context

A Shipping Agent Representative needs the ability to modify and refine Vessel Visit Notifications (VVNs) that are still in progress. During the preparation phase, the representative may discover errors in the estimated arrival/departure times, need to add or remove cargo manifests, or update crew member information.

This user story covers the process of **updating VVNs** while they remain in `InProgress` status and **submitting them** for Port Authority review once all information is complete and accurate.

The representative can:
1. **Update estimated arrival and departure times** to reflect accurate vessel schedules
2. **Add or remove cargo manifests** (loading/unloading) as shipping plans evolve
3. **Add crew member information** required for hazardous cargo compliance
4. **Submit the VVN** to change status from `InProgress` to `Submitted` for Port Authority Officer review

This workflow ensures that VVNs are accurate and complete before entering the approval queue, preventing unnecessary rejections and streamlining port operations.

### 1.1 List of Issues

**Analysis:**

- Identify which fields can be modified in `InProgress` status.
- Define validation rules for update operations and submission criteria.
- Establish business rules for when modifications are allowed vs. prohibited.
- Define status transition rules and permission checks.

**Design:**

- Define service and repository API for update and submit operations.
- Model the flows and components in C4+1 diagrams (4 levels with multiple views).
- Design domain model with proper encapsulation of update logic.
- Ensure validation logic is centralized in domain aggregate.

**Implementation:**

- Implement `VesselVisitService.Update()` for time modifications.
- Implement `VesselVisitService.AddCargoManifest()` and `RemoveCargoManifest()`.
- Implement `VesselVisitService.AddCrewMembers()` for crew information.
- Implement `VesselVisitService.Submit()` for status transition.
- Expose REST API endpoints via `VesselVisitController`.

**Test:**

- Validate update success with proper data.
- Test permission validation (only creator can modify).
- Test status validation (only `InProgress` VVNs can be updated).
- Test submission validation (crew required for hazmat cargo).
- Test all field validations and constraints.
- Test cargo manifest limits (max 2: loading and unloading).

---

## 2. Client Clarifications

- Only the Shipping Agent Representative who created the VVN can modify it.
- VVNs can only be modified while in `InProgress` status.
- Once submitted (`Submitted` status), modifications are prohibited unless the VVN is rejected by Port Authority Officers.
- If a VVN is rejected, it returns to `InProgress` status and can be modified and resubmitted.
- Submission requires crew information if any cargo contains hazardous materials.
- A VVN can have at most 2 cargo manifests: one for Loading and one for Unloading.
- All modifications automatically update the `UpdatedAt` timestamp for audit purposes.

---

## 3. Requirements

**As a** Shipping Agent Representative  
**I want** to change / complete a Vessel Visit Notification while it is still in progress  
**So that** I can correct errors or withdraw requests if necessary.

### Acceptance Criteria

- Representatives can update estimated arrival and departure times.
- Representatives can add or remove cargo manifests (Loading and/or Unloading).
- Representatives can add crew member information.
- Status can be maintained as `InProgress` or changed to `Submitted` by the representative.
- Only the representative who created the VVN can modify it.
- Modifications are only allowed when status is `InProgress`.
- Submission validation ensures crew information is provided for hazardous cargo.
- The system must prevent more than 2 cargo manifests per VVN.
- All validation errors must return clear, actionable error messages.
- Every modification updates the `UpdatedAt` timestamp.

### Dependencies / References

- **US 2.2.8 – Create Vessel Visit Notification:** VVNs must be created before they can be updated.
- **US 2.2.7 – Review and Approve/Reject VVNs:** Submission sends VVNs to Port Authority review queue.
- **US 2.2.10 – View VVN Status:** Representatives can track their VVN status and history.
- **US 2.2.4 – Vessel Record Management:** IMO numbers must reference valid vessels.

---

## 4. Analysis

### 4.1 API Endpoints

| Method | Endpoint | Description |
|---------|-----------|-------------|
| `PATCH /api/vessel-visits/{id}` | Update estimated arrival/departure times |
| `POST /api/vessel-visits/{id}/submit` | Submit VVN for Port Authority review (status → Submitted) |
| `POST /api/vessel-visits/{id}/cargo-manifests` | Add a cargo manifest (Loading or Unloading) |
| `DELETE /api/vessel-visits/{id}/cargo-manifests/{type}` | Remove a cargo manifest by type |
| `POST /api/vessel-visits/{id}/crew-members` | Add crew member information |
| `GET /api/vessel-visits/{id}` | Retrieve VVN details to verify changes |

### 4.2 Domain Model

**Entities:**

- `VesselVisit` (Aggregate Root) - Manages VVN lifecycle with update methods and status transitions.
- `CargoManifest` (Entity) - Represents loading or unloading cargo manifest.
- `Container` (Value Object) - Individual container within a manifest.
- `CrewMember` (Value Object) - Crew member information.

**Services:**

- `VesselVisitService` (Application Layer) - Orchestrates use cases and validates business rules.
- `IVesselVisitService` - Service interface.

**Repositories:**

- `IVesselVisitRepository` (Domain Layer) - Persistence contract.
- `VesselVisitRepository` (Infrastructure Layer) - EF Core implementation.

---

## 5. Data Model

### Vessel Visit Notification (VesselVisit) - Relevant Fields for Updates

| Field | Type | Validation & Comments |
|--------|------|------------------------|
| `id` | int | Auto-generated |
| `imoNumber` | string | IMO number (read-only after creation) |
| `estimatedArrival` | DateTimeOffset | **Updatable**: Expected arrival time with timezone |
| `estimatedDeparture` | DateTimeOffset | **Updatable**: Expected departure time with timezone |
| `status` | enum(`InProgress`,`Submitted`,`Approved`,`Rejected`) | **Updatable**: Can change InProgress → Submitted |
| `crewMembers` | IReadOnlyCollection\<CrewMember> | **Updatable**: Can add crew members |
| `cargoManifests` | IReadOnlyCollection\<CargoManifest> | **Updatable**: Can add/remove manifests (max 2) |
| `createdBy` | int (FK) | Representative who created the VVN (immutable) |
| `createdAt` | DateTime | Auto-generated (UTC, immutable) |
| `updatedAt` | DateTime | **Auto-updated**: On every modification (UTC) |

### Update DTO

| Field | Type | Validation |
|--------|------|------------|
| `estimatedArrival` | DateTimeOffset | Required; must be before `estimatedDeparture` |
| `estimatedDeparture` | DateTimeOffset | Required; must be after `estimatedArrival` |

### Cargo Manifest DTO

| Field | Type | Validation |
|--------|------|------------|
| `manifestType` | enum(`Loading`, `Unloading`) | Required |
| `containers` | List\<ContainerDto> | Required; at least 1 container |

### Crew Member DTO

| Field | Type | Validation |
|--------|------|------------|
| `name` | string | Required |
| `citizenID` | string | Required; valid format |
| `nationality` | string | Required |

---

## 6. Validation Rules

### Domain-Level Validations

- **Status Check**: Only VVNs with status `InProgress` can be modified.
- **Permission Check**: Only the representative who created the VVN (`createdBy`) can modify it.
- **Time Validation**: `estimatedDeparture` must be after `estimatedArrival`.
- **Cargo Manifest Limit**: Maximum 2 manifests per VVN (one Loading, one Unloading).
- **Manifest Type Uniqueness**: Cannot add duplicate manifest types.
- **Submission Validation**: Crew information required if any cargo container has `CargoType == Hazmat`.
- **Status Transitions**:
  - `InProgress` → `Submitted` ✓ (via Submit method)
  - `Submitted` → any ✗ (requires Port Authority decision)
  - `Approved` → any ✗ (terminal state)
  - `Rejected` → `InProgress` ✓ (representative can update)

### Service-Level Validations

- `representativeId` must match `createdBy` field.
- IMO number must reference a valid, existing vessel record.
- All DTO validations (required fields, data annotations).
- Audit trail: All modifications update `updatedAt` timestamp.

---

## 7. Example Requests & Responses

### 7.1 Update Estimated Times

**Request:**
```json
PATCH /api/vessel-visits/42
{
  "estimatedArrival": "2025-11-15T10:00:00Z",
  "estimatedDeparture": "2025-11-16T18:00:00Z"
}
```

**Response (Success):**
```json
200 OK
{
  "id": 42,
  "imoNumber": "IMO9876543",
  "estimatedArrival": "2025-11-15T10:00:00Z",
  "estimatedDeparture": "2025-11-16T18:00:00Z",
  "status": "InProgress",
  "createdBy": 23,
  "createdAt": "2025-10-20T14:00:00Z",
  "updatedAt": "2025-10-25T09:30:00Z",
  "cargoManifests": [],
  "crewMembers": []
}
```

### 7.2 Submit VVN for Review

**Request:**
```json
POST /api/vessel-visits/42/submit?representativeId=23
```

**Response (Success):**
```json
200 OK
{
  "id": 42,
  "imoNumber": "IMO9876543",
  "estimatedArrival": "2025-11-15T10:00:00Z",
  "estimatedDeparture": "2025-11-16T18:00:00Z",
  "status": "Submitted",
  "createdBy": 23,
  "createdAt": "2025-10-20T14:00:00Z",
  "updatedAt": "2025-10-25T10:00:00Z",
  "cargoManifests": [
    {
      "manifestType": "Loading",
      "containers": [...]
    }
  ],
  "crewMembers": [
    {
      "name": "John Smith",
      "citizenID": "123456789",
      "nationality": "USA"
    }
  ]
}
```

### 7.3 Add Cargo Manifest

**Request:**
```json
POST /api/vessel-visits/42/cargo-manifests
{
  "manifestType": "Loading",
  "containers": [
    {
      "containerID": "MSCU1234567",
      "cargoDescription": "Electronics",
      "cargoType": "DryGoods",
      "bay": "01",
      "row": "02",
      "tier": "03"
    }
  ]
}
```

**Response (Success):**
```json
200 OK
{
  "id": 42,
  "imoNumber": "IMO9876543",
  "estimatedArrival": "2025-11-15T10:00:00Z",
  "estimatedDeparture": "2025-11-16T18:00:00Z",
  "status": "InProgress",
  "createdBy": 23,
  "updatedAt": "2025-10-25T11:15:00Z",
  "cargoManifests": [
    {
      "manifestType": "Loading",
      "containers": [
        {
          "containerID": "MSCU1234567",
          "cargoDescription": "Electronics",
          "cargoType": "DryGoods",
          "bay": "01",
          "row": "02",
          "tier": "03"
        }
      ]
    }
  ],
  "crewMembers": []
}
```

### 7.4 Error Response (Invalid Status)

**Request:**
```json
PATCH /api/vessel-visits/42
{
  "estimatedArrival": "2025-11-15T10:00:00Z",
  "estimatedDeparture": "2025-11-16T18:00:00Z"
}
```

**Response (VVN already submitted):**
```json
400 Bad Request
{
  "error": "Only vessel visits in progress can be modified.",
  "currentStatus": "Submitted"
}
```

### 7.5 Error Response (Permission Denied)

**Request:**
```json
PATCH /api/vessel-visits/42
{
  "estimatedArrival": "2025-11-15T10:00:00Z",
  "estimatedDeparture": "2025-11-16T18:00:00Z"
}
```

**Response (Wrong representative):**
```json
400 Bad Request
{
  "error": "Representative does not have permission to modify this vessel visit."
}
```

### 7.6 Error Response (Crew Required for Hazmat)

**Request:**
```json
POST /api/vessel-visits/42/submit?representativeId=23
```

**Response (Hazmat cargo without crew):**
```json
400 Bad Request
{
  "error": "Crew information is required when handling hazardous cargo."
}
```

---

## 8. Implementation Notes

### Code Changes Required

1. **Domain Model Updates:**
   - `UpdateEstimatedTimes(DateTimeOffset arrival, DateTimeOffset departure)` method
   - `AddCargoManifest(CargoManifest manifest)` with max 2 validation
   - `RemoveCargoManifest(ManifestType type)` method
   - `AddCrewMember(CrewMember member)` method
   - `Submit()` method with crew validation for hazmat
   - `EnsureCanBeModified()` private method to check status and prevent invalid updates

2. **Service Layer Updates:**
   - `Update(int id, UpdateVesselVisitDto dto, int representativeId)` - validates permission and status
   - `Submit(int id, int representativeId)` - validates completion criteria
   - `AddCargoManifest(int id, CreateCargoManifestDto dto, int representativeId)`
   - `RemoveCargoManifest(int id, ManifestType type, int representativeId)`
   - `AddCrewMembers(int id, List<CreateCrewMemberDto> crew, int representativeId)`

3. **Controller Updates:**
   - `PATCH Update(int id, UpdateVesselVisitDto dto)` endpoint
   - `POST Submit(int id, int representativeId)` endpoint
   - `POST AddCargoManifest(int id, CreateCargoManifestDto dto)` endpoint
   - `DELETE RemoveCargoManifest(int id, ManifestType type)` endpoint
   - `POST AddCrewMembers(int id, List<CreateCrewMemberDto> crew)` endpoint

4. **Repository Updates:**
   - No changes required; existing `UpdateAsync` and `SaveChangesAsync` handle persistence

---

## 9. Workflow Summary

```
1. Representative creates VVN (status = "InProgress")
2. Representative reviews and realizes changes are needed:
   a) Update estimated arrival/departure times
   b) Add cargo manifests (Loading and/or Unloading)
   c) Add crew members (required for hazmat cargo)
   d) Remove incorrect cargo manifests
3. Representative submits VVN → status = "Submitted"
4. Port Authority Officer reviews VVN:
   a) If approved → status = "Approved" (terminal)
   b) If rejected → status = "Rejected" (can be modified and resubmitted)
5. If rejected:
   - Representative updates VVN → status back to "InProgress"
   - Representative makes corrections
   - Representative resubmits → status = "Submitted"
   - Officer reviews again (goto step 4)
```

---

## 10. Testing Scenarios

### Happy Path - Update Times

1. Create a VVN with initial times
2. Update arrival and departure times with valid future dates
3. Verify `updatedAt` timestamp changed
4. Verify status remains `InProgress`

### Happy Path - Add and Remove Cargo

1. Create a VVN
2. Add Loading manifest → Verify added
3. Add Unloading manifest → Verify added
4. Try to add 3rd manifest → Expect 400 error (max 2)
5. Remove Loading manifest → Verify removed
6. Add new Loading manifest → Verify added

### Happy Path - Submit with Crew

1. Create a VVN with hazmat cargo
2. Add crew members
3. Submit VVN → Verify status = `Submitted`

### Error - Invalid Status

1. Create and submit a VVN (status = `Submitted`)
2. Try to update times → Expect 400 error "Only in progress can be modified"

### Error - Permission Denied

1. Representative A creates a VVN
2. Representative B tries to update it → Expect 400 error "Permission denied"

### Error - Missing Crew for Hazmat

1. Create a VVN with hazmat cargo
2. Try to submit without adding crew → Expect 400 error "Crew required for hazardous cargo"

### Error - Invalid Time Range

1. Create a VVN
2. Try to update with departure before arrival → Expect 400 error "Departure must be after arrival"

### Error - Duplicate Manifest Type

1. Create a VVN
2. Add Loading manifest
3. Try to add another Loading manifest → Expect 400 error "Manifest type already exists"

### Reject and Resubmit Flow

1. Create and submit a VVN
2. Officer rejects it (status = `Rejected`)
3. Representative updates times → Verify allowed
4. Representative adds missing crew → Verify allowed
5. Representative resubmits → Verify status = `Submitted`

---

## 11. Related User Stories

- **US 2.2.8:** Create Vessel Visit Notification (prerequisite)
- **US 2.2.7:** Review and Approve/Reject VVNs (consequence of submission)
- **US 2.2.10:** View VVN status and history (reporting)
- **US 2.2.4:** Vessel Record Management (IMO validation dependency)

---

## 12. C4+1 Model Diagrams

### Level 1 - System Context
- **Logical View:** [`level-1/logical-view/use-case.puml`](level-1/scenario-view/use-case.puml) - Use case diagram
- **Logical View:** [`level-1/logical-view/components.puml`](level-1/logical-view/components.puml) - System context
- **Process View:** [`level-1/process-view/ssd-update.puml`](level-1/process-view/ssd-update.puml) - System sequence diagram (Update)
- **Process View:** [`level-1/process-view/ssd-submit.puml`](level-1/process-view/ssd-submit.puml) - System sequence diagram (Submit)

### Level 2 - Containers
- **Logical View:** [`level-2/logical-view/components.puml`](level-2/logical-view/components.puml) - Container diagram
- **Implementation View:** [`level-2/implementation-view/packages.puml`](level-2/implementation-view/packages.puml) - Package structure
- **Process View:** [`level-2/process-view/ssd-update.puml`](level-2/process-view/ssd-update.puml) - Container-level SSD (Update)
- **Process View:** [`level-2/process-view/ssd-submit.puml`](level-2/process-view/ssd-submit.puml) - Container-level SSD (Submit)

### Level 3 - Components
- **Logical View:** [`level-3/logical-view/components.puml`](level-3/logical-view/components.puml) - Component diagram
- **Implementation View:** [`level-3/implementation-view/packages.puml`](level-3/implementation-view/packages.puml) - DDD layers
- **Physical View:** [`level-3/physical-view/deployment.puml`](level-3/physical-view/deployment.puml) - Deployment architecture
- **Process View:** [`level-3/process-view/ssd-update.puml`](level-3/process-view/ssd-update.puml) - Component-level SSD (Update)
- **Process View:** [`level-3/process-view/ssd-submit.puml`](level-3/process-view/ssd-submit.puml) - Component-level SSD (Submit)

### Level 4 - Code
- **Logical View:** [`level-4/logical-view/components.puml`](level-4/logical-view/components.puml) - Detailed DDD components
- **Implementation View:** [`level-4/implementation-view/classes.puml`](level-4/implementation-view/classes.puml) - Class diagram
- **Physical View:** [`level-4/physical-view/deployment.puml`](level-4/physical-view/deployment.puml) - Infrastructure details
- **Process View:** [`level-4/process-view/sd-update.puml`](level-4/process-view/sd-update.puml) - Detailed sequence (Update)
- **Process View:** [`level-4/process-view/sd-submit.puml`](level-4/process-view/sd-submit.puml) - Detailed sequence (Submit)
