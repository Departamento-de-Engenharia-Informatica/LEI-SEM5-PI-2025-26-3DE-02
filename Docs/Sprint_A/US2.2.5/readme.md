# User Story 2.2.5 – Shipping Agent Organizations Management

## Overview

- **As a** Port Authority Officer
- **I want** to register new shipping agent organizations
- **So that** they can operate within the port’s digital system

## Description
    This user story focuses on the management of **shipping agent organization** within the Port Management System.

## Acceptance Criteria / Comments

- Each organization must have at least an identifier, legal and alternative names, an address, its tax number.

- Each organization must include at least one representative at the time of registration.

- Representatives must be registered with name, citizen ID, nationality, email, and phone number. Email and phone number are used for system notifications, including approval decisions and the authentication process.

## Dependencies/References

- This requirement is directly related to US 2.2.6 (Register/Update/Deactivate new Representative), since each represent must reference a valid organization.
- This requirement is indirectly related to US 2.2.2 (Register Vessel Record) since an Organization is a Vesel Owner/Operator.
## Analysis

![System Sequence Diagram](svg\SSD_UserStory_US2.2.5_Manage_Organizations.svg)

## Usage

This functionality ensures that organizations are properly managed, supporting consistent operations and future scalability of the port system.