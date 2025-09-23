# User Story 2.2.11 – Staff Member Management

## Overview
This folder contains the documentation and diagrams for **User Story 2.2.11**, where a Logistics Operator manages operating staff members in the Port Management System.

## User Story
- **As a** Logistics Operator  
- **I want** to register and manage operating staff members (create, update, deactivate)  
- **So that** the system can accurately reflect staff availability and ensure that only qualified personnel are assigned to resources during scheduling.

## Acceptance Criteria
See: [acceptance-criteria.md](./acceptance-criteria.md)

## C4 Diagrams
- **Context (Level 1):** [01-context/context.puml](./01-context/context.puml), [context.png](./01-context/context.png)  
- **Container (Level 2):** [02-container/container.puml](./02-container/container.puml), [container.png](./02-container/container.png)  
- **Component (Level 3):** [03-component/component.puml](./03-component/component.puml), [component.png](./03-component/component.png)  
- **Code/Domain Model (Level 4):** [04-code/domain-model.puml](./04-code/domain-model.puml), [domain-model.png](./04-code/domain-model.png)  

## Notes
- The **Staff Member Management module** interacts with:
  - **Logistics Operator** (primary actor).  
  - **Qualifications module** (to validate skills).  
  - **Resource Scheduling module** (ensures staff are assignable to equipment).  
