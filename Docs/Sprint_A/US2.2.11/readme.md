# User Story 2.2.11 – Staff Member Management

## Overview
This folder contains the documentation and diagrams for **User Story 2.2.11**, where a Logistics Operator manages operating staff members in the Port Management System.

## User Story
# US2.2.11 - Staff Member Management

**User Story:**
As a Logistics Operator, I want to register and manage operating staff members (create, update, deactivate), so that the system can accurately reflect staff availability and ensure that only qualified personnel are assigned to resources during scheduling.

**Context:**
This feature allows the system to maintain accurate staff availability and qualifications, ensuring only qualified personnel are assigned during scheduling. It supports creating, updating, and deactivating staff, with audit and search capabilities.

## C4 Diagrams
- **Context (Level 1):** [01-context/context.puml](./01-context/context.puml), [context.png](./01-context/context.png)  
- **Container (Level 2):** [02-container/container.puml](./02-container/container.puml), [container.png](./02-container/container.png)  
- **Component (Level 3):** [03-component/component.puml](./03-component/component.puml), [component.png](./03-component/component.png)  


## Notes
- The **Staff Member Management module** interacts with:
  - **Logistics Operator** (primary actor).  
  - **Qualifications module** (to validate skills).  
  - **Resource Scheduling module** (ensures staff are assignable to equipment).  
