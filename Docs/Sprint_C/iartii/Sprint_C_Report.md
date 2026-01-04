# Sprint C - Planning & Scheduling Report

## 1. Introduction

This report documents the work developed during Sprint C for the Planning & Scheduling module (US 4.3). The focus of this sprint was to extend the existing scheduling capabilities with advanced algorithms (Genetic Algorithm), intelligent automation (Algorithm Selection), and optimization tools (Dock Rebalancing). Additionally, exploratory research was conducted on emerging technologies (Robotics & Computer Vision) and communication materials (Explanatory Video) were produced.

The following sections detail the implementation and outcomes for each User Story.

---

## 2. US 4.3.1: Genetic Algorithm for Scheduling

### Overview
A Genetic Algorithm (GA) was implemented to solve the vessel scheduling problem, particularly for large instances where exact methods (optimal) are computationally infeasible. The GA explores the solution space by evolving a population of vessel sequences over multiple generations.

### Implementation Details
The implementation is located in `PrologSchedulingService/genetic_scheduler.pl`.

- **Representation:** A chromosome represents a sequence of vessels to be processed.
- **Fitness Function:** The algorithm minimizes the **total weighted delay** (difference between actual departure and desired departure time).
- **Key Parameters:**
  - `population_size`: Number of individuals in each generation (tunable).
  - `num_generations`: Maximum number of iterations.
  - `prob_crossover`: Probability of combining two parent solutions.
  - `prob_mutation`: Probability of randomly altering a solution to maintain diversity.
  - `time_limit`: Maximum execution time to ensure responsiveness.

### Features
- **Multi-Crane Support:** The algorithm adapts processing times based on the number of assigned cranes.
- **Elitism:** The best solutions from the previous generation are preserved.
- **Stagnation Detection:** The search terminates early if no improvement is observed for a defined number of generations.

---

## 3. US 4.3.2: Automatic Algorithm Selection

### Overview
To balance solution quality and computation time, an intelligent selection mechanism was implemented to automatically choose the most suitable algorithm based on the problem size.

### Implementation Details
The logic is implemented in `PrologSchedulingService/server.pl` via the `select_algorithm/5` predicate.

### Selection Policy
The system evaluates the number of vessels (`N`) and applies the following thresholds:

1.  **Optimal Algorithm (N ≤ 6):**
    -   **Complexity:** O(N!)
    -   **Reasoning:** For small instances (up to 720 permutations), the exhaustive search is fast (< 100ms) and guarantees the mathematically best schedule.

2.  **Heuristic Algorithm (7 ≤ N ≤ 20):**
    -   **Complexity:** O(N log N)
    -   **Reasoning:** For medium instances, the greedy heuristic (Shortest Job First) provides a good trade-off, generating near-optimal solutions in milliseconds.

3.  **Genetic Algorithm (N > 20):**
    -   **Complexity:** Metaheuristic (scalable)
    -   **Reasoning:** For large instances, the search space is too vast for exact methods. The GA provides high-quality solutions within a fixed time budget, outperforming simple heuristics on complex constraints.

---

## 4. US 4.3.3: Dock Rebalancing

### Overview
The Dock Rebalancing module optimizes the distribution of approved vessel visits across available docks *before* the daily schedule is generated. The goal is to minimize expected delays and balance dock utilization.

### Implementation Details
The implementation is found in `PrologSchedulingService/dock_rebalancer.pl`.

- **Algorithm:** A greedy optimization strategy that:
    1.  Sorts vessels by workload (operation time).
    2.  Iteratively assigns each vessel to the dock that minimizes a cost function.
- **Cost Function:** Considers **Dock Utilization** (target 50-80%) and **Estimated Delay**.
- **Constraints:**
    -   **Physical Compatibility:** Checks vessel length/draft against dock capacity.
    -   **Crane Availability:** Considers the number of cranes at each dock.

### Metrics & Reporting
The system calculates and reports:
-   **Total Delay:** Expected delay across all vessels.
-   **Average Utilization:** Percentage of dock capacity used.
-   **Improvement:** Percentage reduction in delay compared to the initial allocation.
-   **Reassignments:** List of vessels moved to different docks with justification.

---

## 5. US 4.3.4: Robotics and Computer Vision Study

### Overview
A study was conducted to evaluate the state of the art in Robotics and Computer Vision for port logistics, identifying potential integrations for future system iterations.

**GenAI Usage:** In 4.3.4. GenAi was used to gather information and enhace the text.

### Key Findings

#### 1. Autonomous Cranes (Robotics)
-   **Technology:** Ship-to-Shore (STS) cranes equipped with LiDAR and PLCs for automated container handling.
-   **Impact:** Increases operational speed by 20-30% and reduces human error/accidents.
-   **Integration:** The current scheduling module could interface with Crane Control Systems (CCS) to send optimized sequence commands directly to robotic units.

#### 2. Automated Cargo Inspection (Computer Vision)
-   **Technology:** High-resolution cameras and OCR (Optical Character Recognition) at gates and cranes.
-   **Application:**
    -   **Container ID Recognition:** Automatically reading ISO codes (e.g., BIC codes) to verify manifest data.
    -   **Damage Detection:** Using ML models (e.g., YOLO, ResNet) to detect dents or rust on containers during loading/unloading.
-   **Impact:** Eliminates manual checking bottlenecks and improves inventory accuracy.

#### 3. Safety Monitoring
-   **Technology:** Real-time video analytics monitoring dock areas.
-   **Application:** Detecting unauthorized personnel in hazardous zones (PPE detection) or collision risks between AGVs (Automated Guided Vehicles).

### Conclusion
Integrating these technologies would require extending the current API to ingest real-time telemetry (crane status) and visual data streams, moving from a static planning system to a dynamic, reactive digital twin.

---

## 6. US 4.3.5: Explanatory Video

### Overview
A short explanatory video was produced to demonstrate the system's scheduling logic to non-technical stakeholders.

**GenAI Usage:** In 4.3.5. we used to generate the guide text and to generate the video.

### Video Content Summary
The video (approx. 2 minutes) covers the following narrative arc:

1.  **The Challenge:** Visualizing a busy port day with multiple vessels arriving and limited resources (docks/cranes).
2.  **The Input:** Showing how the operator inputs vessel data (arrival time, container count).
3.  **The Logic (The "Black Box"):**
    -   *Animation:* A visual representation of the **Genetic Algorithm** evolving. Bars representing vessels are shuffled and stacked to find the shortest total time.
    -   *Comparison:* Side-by-side view of a "Bad Schedule" (high delays) vs. the "Optimized Schedule" (smooth flow).
4.  **The Result:** The final Gantt chart view in the Single Page Application (SPA), showing vessels assigned to docks without overlap.
5.  **Benefits:** Closing summary highlighting reduced costs and faster turnaround times.

### Format
-   **Duration:** 2:15
-   **Format:** MP4 (1080p)
-   **Style:** Animated infographics with voiceover narration.

---

## 7. Conclusions

Sprint C successfully delivered advanced intelligence features to the Port Management System. The **Genetic Algorithm** ensures scalability for complex days, while the **Automatic Selection** mechanism optimizes the user experience by hiding complexity. The **Dock Rebalancer** adds a strategic layer to resource planning. Finally, the research into **Robotics/CV** and the **Explanatory Video** pave the way for future roadmap discussions and stakeholder engagement.

