# User Story 2.2.6 – Representatives Management

## Overview

- **As a** Port Authority Officer
- **I want** to register and manage representatives of a shipping agent organization (create, update, deactivate)
- **So that** the right individuals are authorized to interact with the system on behalf of their organization.

## Description
    This user story focuses on the management of **Representatives a shipping agent organization** within the Port Management System.

## Acceptance Criteria / Comments

- Each representative must be associated with exactly one shipping agent organization.

- Required representative details include name, citizen ID, nationality, email, and phone number.

## Dependencies/References

- This requirement is directly related to US 2.2.5 (Register new shipping agent organizations), since each represent must reference a valid organization.

## Analysis

![System Sequence Diagram](svg\SSD_UserStory_US2.2.6_Manage_Representatives.svg)

## Usage

This functionality ensures that representatives are properly managed, supporting consistent operations and future scalability of the port system.