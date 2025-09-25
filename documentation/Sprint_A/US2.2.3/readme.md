# User Story 2.2.3 – Register and update docks

## Overview
This folder contains the documentation and diagrams for **User Story 2.2.3**, where a Logistics Operator manages operating staff members in the Port Management System.

## User Story
- **As a** Port Authority Officer  
- **I want** to register and update vessel records  
- **So that** valid vessels can be referenced in visit notifications

## Acceptance Criteria
See: [acceptance-criteria.md](./acceptance-criteria.md)

## C4 Diagrams
- **Context (Level 1):** [Context.puml](C4/Context.puml), [context.png](./01-context/context.png)  
- **Container (Level 2):** [Container.puml](C4/Container.puml), [container.png](./02-container/container.png)  
- **Component (Level 3):** [Component.puml](C4/Component.puml), [component.png](./03-component/component.png)  

## Notes
- The **Staff Member Management module** interacts with:
  - **Logistics Operator** (primary actor).  
  - **Qualifications module** (to validate skills).  
  - **Resource Scheduling module** (ensures staff are assignable to equipment).  
