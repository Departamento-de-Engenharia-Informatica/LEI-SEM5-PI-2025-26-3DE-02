# User Story 2.2.7 – Review and Approve/Reject Vessel Visit Notifications

## Overview

- **As a** Port Authority Officer  
- **I want** to review pending Vessel Visit Notifications and approve or reject them  
- **So that** docking schedules remain under port control.

## Description

This user story covers the process of **reviewing, approving, or rejecting submitted Vessel Visit Notifications (VVNs)** by an authorized **Port Authority Officer**.  
Once a Shipping Agent Representative submits a VVN (status = "Submitted"), it enters a review queue where Port Authority Officers can evaluate the notification details, verify completeness, and make a decision.

The officer has two main actions:
1. **Approve** the VVN and assign a temporary dock for berthing
2. **Reject** the VVN with a reason for rejection

All decisions are permanently logged with timestamp, officer ID, and decision outcome for auditing and compliance purposes.

## Acceptance Criteria / Comments

- Port Authority Officers can view all VVNs with status "Submitted" (pending review).
- When a notification is **approved**, the officer must assign a (temporary) dock on which the vessel should berth.
- When a notification is **rejected**, the officer must provide a reason for rejection (e.g., "Missing crew information", "Invalid cargo manifest", "Dock unavailable").
- If rejected, the shipping agent representative may review and update the notification for a new submission and decision.
- All decisions (approve/reject) must be logged with:
  - **Timestamp** of the decision
  - **Officer ID** who made the decision
  - **Decision outcome** (Approved or Rejected)
  - **Assigned dock ID** (if approved)
  - **Rejection reason** (if rejected)
- Once approved or rejected, the VVN cannot be modified unless it's rejected and resubmitted.
- Approved VVNs transition to status "Approved" and cannot be changed.
- Rejected VVNs transition to status "Rejected" and can be updated by the representative and resubmitted.
- The system must validate that the assigned dock exists and is available during the vessel's estimated arrival/departure window.

## Dependencies / References

- **US 2.2.8 – Vessel Visit Notification Creation & Submission:** VVNs must be submitted before review.
- **US 2.2.1 – Dock Management:** Docks must exist and be available for assignment.
- **US 2.2.5 / 2.2.6 – Shipping Agent and Representative Management:** Representatives can resubmit rejected VVNs.
- **US 2.2.10 – View VVN Status:** Representatives can track approval/rejection status.

## Analysis

![System Sequence Diagram](svg/system-sequence-diagram-US2.2.7.svg)

The diagram illustrates how a Port Authority Officer reviews a submitted VVN and either approves it with a dock assignment or rejects it with a reason.

---

## Main API Endpoints

| Method | Endpoint | Description |
|---------|-----------|-------------|
| `GET /api/vessel-visits?status=Submitted` | List all pending VVNs awaiting review |
| `GET /api/vessel-visits/{id}` | Retrieve a specific VVN with all details for review |
| `POST /api/vessel-visits/{id}/approve` | Approve a VVN and assign a dock (requires dockId and officerId) |
| `POST /api/vessel-visits/{id}/reject` | Reject a VVN with a reason (requires rejectionReason and officerId) |
| `GET /api/vessel-visits/{id}/decision-log` | Retrieve the decision audit log for a VVN |

---

## Data Model

### Vessel Visit Notification (VesselVisit) - Updated Fields

| Field | Type | Validation & Comments |
|--------|------|------------------------|
| `id` | int | Auto-generated |
| `imoNumber` | string | IMO number of the vessel (references VesselRecord) |
| `estimatedArrival` | DateTimeOffset | Expected time of arrival with timezone |
| `estimatedDeparture` | DateTimeOffset | Expected time of departure with timezone |
| `status` | enum(`InProgress`,`Submitted`,`Approved`,`Rejected`) | Current status of the VVN |
| `assignedDockId` | int? (FK to Dock) | **NEW**: Nullable; set when approved; references the dock where vessel will berth |
| `rejectionReason` | string? | **NEW**: Nullable; set when rejected; explains why VVN was rejected |
| `decisionLog` | IReadOnlyCollection\<VesselVisitDecision> | **NEW**: Audit trail of all approval/rejection decisions |
| `crewMembers` | IReadOnlyCollection\<CrewMember> | Crew information (mandatory for Hazmat cargo) |
| `cargoManifests` | IReadOnlyCollection\<CargoManifest> | 0-2 manifests (Loading and/or Unloading) |
| `createdBy` | int (FK to ShippingAgentRepresentative) | Representative who created the VVN |
| `createdAt` | DateTime | Auto-generated (UTC) |
| `updatedAt` | DateTime | Auto-updated on every modification (UTC) |

### Vessel Visit Decision (VesselVisitDecision) - NEW Entity

| Field | Type | Validation & Comments |
|--------|------|------------------------|
| `id` | int | Auto-generated |
| `vesselVisitId` | int (FK) | Reference to the VVN |
| `decisionType` | enum(`Approved`,`Rejected`) | The decision outcome |
| `officerId` | int (FK to Staff) | Port Authority Officer who made the decision |
| `assignedDockId` | int? (FK to Dock) | Dock assigned if approved; null if rejected |
| `rejectionReason` | string? | Reason provided if rejected; null if approved |
| `decisionTimestamp` | DateTime | When the decision was made (UTC) |

---

## Validation Rules

### Domain-Level Validations

- Only VVNs with status `Submitted` can be approved or rejected.
- **Approve** action requires:
  - Valid `officerId` (must reference an existing Port Authority Officer)
  - Valid `dockId` (must reference an existing dock)
  - Dock must be available during the vessel's `estimatedArrival` to `estimatedDeparture` window
- **Reject** action requires:
  - Valid `officerId`
  - Non-empty `rejectionReason` (minimum 10 characters)
- Status transitions:
  - `Submitted` → `Approved` ✓ (via Approve method with dock assignment)
  - `Submitted` → `Rejected` ✓ (via Reject method with reason)
  - `Approved` → any ✗ (terminal state)
  - `Rejected` → `InProgress` ✓ (representative can update and resubmit)
  - `Rejected` → `Submitted` ✓ (representative resubmits after updates)
- Each decision is permanently logged in the `decisionLog` collection.
- `updatedAt` is automatically set to the current timestamp on any status change.

### Service-Level Validations

- `officerId` must reference a valid Staff member with role "Port Authority Officer".
- `dockId` must reference an existing dock in the system.
- Dock availability check: no other approved VVN overlaps with the requested time window.
- All decision actions are audited and immutable once logged.

---

## Example Request (Approve)

```json
POST /api/vessel-visits/45/approve
{
  "officerId": 12,
  "dockId": 5
}
```

## Example Response (Approve - Success)

```json
200 OK
{
  "id": 45,
  "imoNumber": "IMO9876543",
  "estimatedArrival": "2025-11-10T08:00:00Z",
  "estimatedDeparture": "2025-11-11T20:00:00Z",
  "status": "Approved",
  "assignedDockId": 5,
  "rejectionReason": null,
  "createdBy": 23,
  "createdAt": "2025-10-14T14:00:00Z",
  "updatedAt": "2025-10-17T09:30:00Z",
  "decisionLog": [
    {
      "id": 1,
      "decisionType": "Approved",
      "officerId": 12,
      "assignedDockId": 5,
      "rejectionReason": null,
      "decisionTimestamp": "2025-10-17T09:30:00Z"
    }
  ]
}
```

## Example Request (Reject)

```json
POST /api/vessel-visits/46/reject
{
  "officerId": 12,
  "rejectionReason": "Missing crew information for hazardous cargo containers. Please provide complete crew manifest including names, citizen IDs, and nationalities."
}
```

## Example Response (Reject - Success)

```json
200 OK
{
  "id": 46,
  "imoNumber": "IMO1234567",
  "estimatedArrival": "2025-11-12T06:00:00Z",
  "estimatedDeparture": "2025-11-13T18:00:00Z",
  "status": "Rejected",
  "assignedDockId": null,
  "rejectionReason": "Missing crew information for hazardous cargo containers. Please provide complete crew manifest including names, citizen IDs, and nationalities.",
  "createdBy": 25,
  "createdAt": "2025-10-15T10:00:00Z",
  "updatedAt": "2025-10-17T10:15:00Z",
  "decisionLog": [
    {
      "id": 2,
      "decisionType": "Rejected",
      "officerId": 12,
      "assignedDockId": null,
      "rejectionReason": "Missing crew information for hazardous cargo containers. Please provide complete crew manifest including names, citizen IDs, and nationalities.",
      "decisionTimestamp": "2025-10-17T10:15:00Z"
    }
  ]
}
```

## Example Error Response (Invalid Status)

```json
400 Bad Request
{
  "error": "Only submitted vessel visits can be approved or rejected.",
  "currentStatus": "InProgress"
}
```

## Example Error Response (Missing Rejection Reason)

```json
400 Bad Request
{
  "error": "Rejection reason is required and must be at least 10 characters."
}
```

---

## Implementation Notes

### Code Changes Required

1. **Domain Model Updates:**
   - Add `AssignedDockId` (int?) property to `VesselVisit`
   - Add `RejectionReason` (string?) property to `VesselVisit`
   - Create new `VesselVisitDecision` entity for audit logging
   - Add `DecisionLog` collection to `VesselVisit`
   - Update `Approve(int officerId, int dockId)` method signature
   - Update `Reject(int officerId, string rejectionReason)` method signature

2. **Service Layer Updates:**
   - Update `IVesselVisitService.Approve()` to accept `ApproveVesselVisitDto`
   - Update `IVesselVisitService.Reject()` to accept `RejectVesselVisitDto`
   - Add validation for officer ID and dock ID
   - Add dock availability checking logic

3. **Controller Updates:**
   - Update `VesselVisitController.Approve()` endpoint to accept request body
   - Update `VesselVisitController.Reject()` endpoint to accept request body
   - Add proper error handling and validation responses

4. **Repository Updates:**
   - No changes required; existing `UpdateAsync` method handles persistence

5. **Infrastructure Updates:**
   - Add EF Core configuration for `VesselVisitDecision` entity
   - Add migration for new fields and decision log table

---

## Workflow Summary

```
1. Shipping Agent Representative creates VVN (status = "InProgress")
2. Representative submits VVN (status = "Submitted")
3. Port Authority Officer reviews pending VVN
4. Officer decides:
   a) APPROVE → Assign dock → VVN status = "Approved" → Log decision
   b) REJECT → Provide reason → VVN status = "Rejected" → Log decision
5. If rejected:
   - Representative can update VVN (status back to "InProgress")
   - Representative resubmits (status = "Submitted")
   - Officer reviews again (goto step 3)
6. If approved:
   - VVN is final and cannot be changed
   - Vessel can proceed to berthing at assigned dock
```

---

## Testing Scenarios

1. **Happy Path - Approve:**
   - Submit a valid VVN
   - Approve with valid officer ID and available dock
   - Verify status = "Approved", dock assigned, decision logged

2. **Happy Path - Reject:**
   - Submit a VVN with missing information
   - Reject with valid reason
   - Verify status = "Rejected", reason recorded, decision logged

3. **Reject and Resubmit:**
   - Reject a VVN
   - Representative updates VVN
   - Representative resubmits
   - Approve on second review
   - Verify both decisions are in decision log

4. **Invalid Status:**
   - Try to approve an "InProgress" VVN → Expect 400 error
   - Try to reject an "Approved" VVN → Expect 400 error

5. **Missing Required Fields:**
   - Try to approve without dock ID → Expect 400 error
   - Try to reject without reason → Expect 400 error

6. **Dock Unavailability:**
   - Try to assign a dock that's already booked → Expect 409 conflict error

7. **Audit Trail:**
   - Approve a VVN, reject and resubmit, approve again
   - Verify all 2 decisions are logged with correct timestamps and officer IDs

---

## Related User Stories

- **US 2.2.8:** Shipping Agent creates and submits VVN (prerequisite)
- **US 2.2.9:** Shipping Agent edits rejected VVN (consequence of rejection)
- **US 2.2.10:** View VVN status and decision history (reporting)
- **US 2.2.1:** Dock management (dock assignment dependency)
