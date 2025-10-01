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

## Dependencies/References

- This requirement is directly related to US 2.2.1 (Register and update vessel types), since each vessel must reference a valid vessel type.
- It also relates to the System Description, section 3.1.3 (Vessels), which defines the importance of vessel categories (e.g., feeder, Panamax, Post-Panamax, ULCV) in determining operational constraints such as dock size, crane requirements, and cargo capacity ("The size, type, and cargo capacity of a vessel strongly influence its operational needs at the port, such as the length of dock required, the number of STS cranes that can be engaged, and the volume of containers to be handled.").

## Analysis

![System Sequence Diagram](svg\SSD_USerStory_US2.2.2_Manage_Vessels.svg)

## Usage

This functionality ensures that vessel records are properly managed, supporting consistent operations and future scalability of the port system.