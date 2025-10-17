# Project Glossary (Port Logistics System)

| Term                                                  | Description                                                                                                                                   |
|-------------------------------------------------------|-----------------------------------------------------------------------------------------------------------------------------------------------|
| **Port Authority**                                    | Governing body that manages port facilities, assigns docks, validates shipping agents, and ensures compliance with regulations.               |
| **Dock (Quay)**                                       | The physical location where vessels berth for loading and unloading operations. Each dock may have one or more STS cranes.                    |
| **Container Yard**                                    | Area used for temporary storage of containers inside the port before they are moved to warehouses or external transport.                      |
| **Warehouse**                                         | Facility within the port for storing cargo that requires inspection, customs processing, or consolidation.                                    |
| **Logistic Resources**                                | All physical and human resources used in port operations, including cranes, trucks, and operating staff.                                      |
| **STS Crane (Ship-to-Shore Crane)**                   | Large fixed crane installed at a dock, used to lift containers directly between vessels and dockside.                                         |
| **Yard Gantry Crane**                                 | Mobile crane used for stacking, moving, and organizing containers in the yard.                                                                |
| **Terminal Truck (Tractor)**                          | Vehicle used to transport containers between docks, yards, and warehouses.                                                                    |
| **Operating Staff**                                   | Human resources required for port operations, such as crane operators, truck drivers, and yard planners.                                      |
| **Operational Window**                                | The time slots when a resource (equipment or staff) is available for operations.                                                              |
| **Operational Capacity**                              | The throughput a resource can handle (e.g., containers/hour for cranes, containers/trip for trucks).                                          |
| **Setup Time**                                        | Preparation time needed before a resource becomes operational (e.g., refueling a truck, calibrating a crane).                                 |
| **Vessel**                                            | Ship that arrives at the port, usually container vessels such as Feeder, Panamax, Post-Panamax, or ULCV. Identified by an IMO number.         |
| **IMO Number**                                        | International Maritime Organization unique identification number assigned to vessels (format: IMO followed by 7 digits including check digit). |
| **TEU (Twenty-foot Equivalent Unit)**                 | Standard unit for measuring container capacity, based on a 20-foot container.                                                                 |
| **Bay / Row / Tier**                                  | Structural divisions on a vessel where containers are stored: bays (length), rows (width), tiers (height).                                    |
| **Shipping Agent**                                    | Organization representing a vessel's owner/operator, responsible for submitting Vessel Visit notifications and Cargo Manifests.               |
| **Shipping Agent Representative**                     | System role and individual authorized to submit notifications and cargo manifests on behalf of a shipping agent organization.                 |
| **Vessel Visit**                                      | Planned arrival and departure of a vessel at the port, including loading/unloading tasks and dock assignment.                                 |
| **VVN (Vessel Visit Notification)**                   | Acronym for Vessel Visit Notification - formal request submitted by a shipping agent with vessel's ETA, ETD, cargo, and crew details.         |
| **Cargo Manifest**                                    | Document submitted by the shipping agent listing all containers to be loaded or unloaded, with their IDs, content type, and vessel positions. |
| **Unloading Manifest**                                | Cargo manifest detailing all containers to be discharged from the vessel upon arrival.                                                        |
| **Loading Manifest**                                  | Cargo manifest listing all containers to be loaded onto the vessel before departure.                                                          |
| **Container ID (ISO 6346)**                           | International standard for uniquely identifying containers (format: 3 letters + U + 6 digits + 1 check digit, e.g., MSKU3881445).             |
| **Manifest Type**                                     | Classification of cargo manifest indicating whether it is for Loading or Unloading operations.                                                |
| **Cargo Type**                                        | Classification of container contents: General, Reefer (refrigerated), Hazmat (hazardous), Oversized, Electronics, or Other.                   |
| **HAZMAT Cargo (Hazardous Materials)**                | Hazardous materials requiring special handling, safety officers, crew information disclosure, and additional approval.                        |
| **Reefer Cargo**                                      | Refrigerated containers requiring temperature control and power supply during storage and transport.                                          |
| **Crew Member**                                       | Individual working on a vessel, identified by name, citizen ID, and nationality; information required when handling hazardous cargo.          |
| **Citizen ID**                                        | Alphanumeric identifier for crew members, up to 20 characters, used for identification and compliance purposes.                               |
| **ETA (Estimated Time of Arrival)**                   | Expected date and time when a vessel will arrive at the port.                                                                                 |
| **ETD (Estimated Time of Departure)**                 | Expected date and time when a vessel will depart from the port.                                                                               |
| **Vessel Visit Status**                               | Current state of a vessel visit notification: InProgress (draft/editable), Submitted (awaiting review), Approved, or Rejected.                |
| **InProgress Status**                                 | Initial state of a VVN when created; allows modifications, additions, and edits before submission.                                            |
| **Submitted Status**                                  | State of a VVN after shipping agent completes and submits it for Port Authority review; no longer editable.                                   |
| **Approved Status**                                   | Final state when Port Authority accepts the VVN, allowing vessel berthing and operations to proceed.                                          |
| **Rejected Status**                                   | Final state when Port Authority declines the VVN, requiring resubmission with corrections.                                                    |
| **Resource Code**                                     | Alphanumeric identifier (up to 50 characters) uniquely identifying a logistic resource in the system.                                         |
| **Resource Kind**                                     | Type classification for logistic resources: Crane_Fixed (STS), Crane_Mobile (Yard Gantry), Truck, or Other.                                  |
| **Resource Status**                                   | Current operational state of a resource: Active (available for use), Inactive (not available), or UnderMaintenance (temporarily unavailable). |
| **Crane Capacity**                                    | Throughput measurement for cranes, expressed in containers per hour (e.g., 40 containers/hour).                                               |
| **Truck Capacity**                                    | Capacity measurement for trucks, defined by containers per trip and average speed in km/h.                                                    |
| **Generic Capacity**                                  | Flexible capacity description for resources that don't fit standard capacity models (up to 200 characters).                                   |
| **Dock Assignment Algorithm**                         | Decision process (potentially intelligent) that assigns vessels to docks considering vessel type, dock capacity, and scheduling constraints.  |
| **Resource Allocation and Task Sequencing Algorithm** | Algorithm used by the Logistics Operator to plan and optimize the use of cranes, trucks, and staff in loading/unloading sequences.            |
| **Port Authority Officer**                            | System role responsible for approving/rejecting vessel visits, assigning docks, and overseeing compliance.                                    |
| **Logistics Operator**                                | System role responsible for scheduling and monitoring operational tasks, including resource allocation.                                       |
| **Administrator**                                     | System role that manages user accounts, permissions, and system configurations.                                                               |
| **Vessel Type**                                       | Classification of vessels by size and capacity (e.g., Feeder, Panamax, Post-Panamax, ULCV) with specific dimensional constraints.            |
| **Vessel Dimensions**                                 | Physical specifications of a vessel type: maximum number of rows, bays, and tiers for container stowage.                                      |
| **Berthing**                                          | Process of a vessel docking at a designated quay/dock to perform loading and unloading operations.                                            |
| **Representative Status**                             | Current state of a shipping agent representative: Active (authorized) or Inactive (not authorized to submit notifications).                   |
| **Organization**                                      | Shipping agent company entity identified by alphanumeric code (up to 10 characters), with legal name, address, and tax number.                |
| **Tax Number**                                        | Unique fiscal identification number for shipping agent organizations.                                                                         |
| **3D Port Visualization**                             | Interactive representation of vessels, containers, and resources inside the port for monitoring and decision support.                         |
| **Disaster Recovery**                                 | Procedures to restore port operations in case of failures or emergencies, ensuring continuity.                                                |