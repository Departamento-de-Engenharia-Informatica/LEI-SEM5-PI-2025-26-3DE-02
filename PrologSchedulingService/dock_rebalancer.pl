% ========================================================================
% Dock Rebalancing Algorithm for US 4.3.3
% ========================================================================
% This module implements a dock rebalancing algorithm that optimizes
% the distribution of approved vessel visit notifications across
% available docks to minimize expected vessel departure delays.
%
% The algorithm considers:
% - Vessel characteristics (size, cargo type, container count)
% - Dock capacity and size constraints
% - Crane availability at each dock
% - Current dock utilization and congestion
%
% Author: Port Management System
% Date: 2025-12-31
% ========================================================================

:- module(dock_rebalancer, [
    rebalance_docks/3,
    calculate_dock_utilization/3,
    estimate_delay/3,
    performance_metrics/3
]).

:- use_module(library(lists)).
:- use_module(library(aggregate)).

% ========================================================================
% Main Rebalancing Predicate
% ========================================================================

% rebalance_docks(+VesselVisits, +Docks, -RebalanceResult)
% Main entry point for dock rebalancing
% VesselVisits: List of vessel visit records with current dock assignments
% Docks: List of available docks with their capacities and crane counts
% RebalanceResult: Structure containing original and proposed allocations
rebalance_docks(VesselVisits, Docks, Result) :-
    % Calculate current state metrics
    calculate_current_allocations(VesselVisits, Docks, OriginalAllocations),
    calculate_performance_metrics(VesselVisits, Docks, OriginalMetrics),
    
    % Generate optimized rebalancing proposal
    optimize_dock_assignments(VesselVisits, Docks, NewAssignments),
    
    % Calculate proposed state metrics
    apply_assignments(VesselVisits, NewAssignments, UpdatedVisits),
    calculate_current_allocations(UpdatedVisits, Docks, ProposedAllocations),
    calculate_performance_metrics(UpdatedVisits, Docks, ProposedMetrics),
    
    % Identify reassignments
    identify_reassignments(VesselVisits, NewAssignments, Reassignments),
    
    % Calculate improvement
    OriginalMetrics = metrics(OriginalDelay, _, _, _),
    ProposedMetrics = metrics(ProposedDelay, _, _, _),
    calculate_improvement(OriginalDelay, ProposedDelay, Improvement),
    
    % Build result
    Result = rebalance_result(
        OriginalAllocations,
        ProposedAllocations,
        Reassignments,
        OriginalMetrics,
        ProposedMetrics,
        Improvement
    ).

% ========================================================================
% Optimization Algorithm
% ========================================================================

% optimize_dock_assignments(+VesselVisits, +Docks, -NewAssignments)
% Uses a greedy algorithm with local optimization to reassign vessels
optimize_dock_assignments(VesselVisits, Docks, NewAssignments) :-
    % Sort vessels by container count (larger vessels first)
    map_list_to_pairs(vessel_container_count, VesselVisits, Paired),
    keysort(Paired, Sorted),
    reverse(Sorted, DescSorted),
    pairs_values(DescSorted, SortedVessels),
    
    % Assign vessels to docks using balanced allocation
    balanced_allocation(SortedVessels, Docks, [], NewAssignments).

% vessel_container_count(+VesselVisit, -Count)
% Calculate total container count for a vessel
vessel_container_count(vessel_visit(_, _, _, _, _, CargoManifests, _), Count) :-
    aggregate_all(sum(C), (
        member(manifest(_, Containers), CargoManifests),
        length(Containers, C)
    ), Count).
vessel_container_count(_, 0).

% balanced_allocation(+Vessels, +Docks, +Acc, -Assignments)
% Allocate vessels to docks using balanced workload distribution
balanced_allocation([], _, Assignments, Assignments).
balanced_allocation([Vessel|Rest], Docks, Acc, Assignments) :-
    Vessel = vessel_visit(VesselId, _, ArrivalTime, DepartureTime, _, _CargoManifests, _),
    
    % Calculate container count
    vessel_container_count(Vessel, ContainerCount),
    
    % Find best dock for this vessel
    find_best_dock(VesselId, ArrivalTime, DepartureTime, ContainerCount, Docks, Acc, BestDock),
    
    % Add assignment
    NewAcc = [assignment(VesselId, BestDock)|Acc],
    
    % Continue with remaining vessels
    balanced_allocation(Rest, Docks, NewAcc, Assignments).

% find_best_dock(+VesselId, +Arrival, +Departure, +ContainerCount, +Docks, +CurrentAssignments, -BestDock)
% Find the dock that minimizes congestion and delay while respecting vessel-dock compatibility
find_best_dock(VesselId, _Arrival, _Departure, ContainerCount, Docks, Assignments, BestDock) :-
    findall(
        score(Score, DockId),
        (
            member(dock(DockId, Capacity, CraneCount, _), Docks),
            % Check vessel-dock compatibility (vessel characteristics vs dock constraints)
            vessel_dock_compatible(VesselId, DockId),
            % Check if dock can handle the vessel capacity
            dock_can_handle(DockId, ContainerCount, Capacity),
            % Calculate score for this dock
            calculate_dock_score(DockId, ContainerCount, CraneCount, Capacity, Assignments, Score)
        ),
        Scores
    ),
    % Select dock with best (lowest) score
    select_best_dock(Scores, Docks, BestDock).

% select_best_dock(+Scores, +Docks, -BestDock)
% Select best dock from scores or fallback to first available
select_best_dock([], [dock(BestDock, _, _, _)|_], BestDock).
select_best_dock([score(_, BestDock)|_], _, BestDock) :- !.
select_best_dock(Scores, _, BestDock) :-
    Scores \= [],
    sort(Scores, [score(_, BestDock)|_]).

% dock_can_handle(+DockId, +ContainerCount, +Capacity)
% Check if dock has sufficient capacity
dock_can_handle(_, ContainerCount, Capacity) :-
    ContainerCount =< Capacity.

% calculate_dock_score(+DockId, +ContainerCount, +CraneCount, +Capacity, +Assignments, -Score)
% Calculate a score for assigning a vessel to a dock (lower is better)
calculate_dock_score(DockId, ContainerCount, CraneCount, Capacity, Assignments, Score) :-
    % Count containers already assigned to this dock
    aggregate_all(sum(C), (
        member(assignment(_, DockId), Assignments),
        % Get container count for that vessel (simplified: assume average of 50)
        C = 50
    ), AssignedContainers),
    default_if_var(AssignedContainers, 0, TotalAssigned),
    
    % Calculate utilization after adding this vessel
    NewTotal is TotalAssigned + ContainerCount,
    Utilization is NewTotal / Capacity,
    
    % Calculate delay based on crane efficiency
    calculate_processing_time(NewTotal, CraneCount, ProcessingTime),
    
    % Score combines utilization balance and processing efficiency
    % Prefer docks with moderate utilization (50-80%)
    UtilizationPenalty is abs(Utilization - 0.65) * 100,
    
    % Final score (lower is better)
    Score is UtilizationPenalty + ProcessingTime.

% ========================================================================
% Metrics Calculation
% ========================================================================

% calculate_current_allocations(+VesselVisits, +Docks, -Allocations)
% Calculate current dock allocations
calculate_current_allocations(VesselVisits, Docks, Allocations) :-
    findall(
        allocation(DockId, DockName, VesselIds, TotalContainers, Utilization),
        (
            member(dock(DockId, Capacity, _CraneCount, DockName), Docks),
            findall(VId, (
                member(vessel_visit(VId, _, _, _, DockId, _, _), VesselVisits)
            ), VesselIds),
            % Calculate total containers for this dock
            aggregate_all(sum(C), (
                member(vessel_visit(_, _, _, _, DockId, Manifests, _), VesselVisits),
                member(manifest(_, Containers), Manifests),
                length(Containers, C)
            ), TotalContainersRaw),
            default_if_var(TotalContainersRaw, 0, TC),
            Utilization is (TC / Capacity) * 100,
            TotalContainers = TC
        ),
        Allocations
    ).

% calculate_performance_metrics(+VesselVisits, +Docks, -Metrics)
% Calculate overall performance metrics
calculate_performance_metrics(VesselVisits, Docks, Metrics) :-
    % Calculate total expected delay
    aggregate_all(sum(D), (
        member(vessel_visit(_, _, _, _, DockId, Manifests, _), VesselVisits),
        member(dock(DockId, _, CraneCount, _), Docks),
        aggregate_all(sum(C), (member(manifest(_, Containers), Manifests), length(Containers, C)), ContainerCountRaw),
        default_if_var(ContainerCountRaw, 0, CC),
        calculate_processing_time(CC, CraneCount, D)
    ), TotalDelayRaw),
    default_if_var(TotalDelayRaw, 0, TD),
    
    % Calculate average utilization
    length(Docks, DockCount),
    calculate_average_utilization(VesselVisits, Docks, DockCount, AvgUtil),
    
    % Count overloaded and underutilized docks
    calculate_current_allocations(VesselVisits, Docks, Allocations),
    count_overloaded_docks(Allocations, Overloaded),
    count_underutilized_docks(Allocations, Underutilized),
    
    Metrics = metrics(TD, AvgUtil, Overloaded, Underutilized).

% calculate_average_utilization(+VesselVisits, +Docks, +DockCount, -AvgUtil)
calculate_average_utilization(_, _, 0, 0).
calculate_average_utilization(VesselVisits, Docks, DockCount, AvgUtil) :-
    DockCount > 0,
    calculate_current_allocations(VesselVisits, Docks, Allocations),
    aggregate_all(sum(U), member(allocation(_, _, _, _, U), Allocations), SumUtilRaw),
    default_if_var(SumUtilRaw, 0, SumUtil),
    AvgUtil is SumUtil / DockCount.

% count_overloaded_docks(+Allocations, -Count)
count_overloaded_docks(Allocations, Count) :-
    aggregate_all(count, (
        member(allocation(_, _, _, _, U), Allocations),
        U > 90
    ), CountRaw),
    default_if_var(CountRaw, 0, Count).

% count_underutilized_docks(+Allocations, -Count)
count_underutilized_docks(Allocations, Count) :-
    aggregate_all(count, (
        member(allocation(_, _, _, _, U), Allocations),
        U < 30
    ), CountRaw),
    default_if_var(CountRaw, 0, Count).

% ========================================================================
% Helper Predicates
% ========================================================================

% apply_assignments(+VesselVisits, +NewAssignments, -UpdatedVisits)
% Apply new dock assignments to vessel visits
apply_assignments([], _, []).
apply_assignments([Vessel|Rest], Assignments, [UpdatedVessel|UpdatedRest]) :-
    Vessel = vessel_visit(VId, IMO, Arrival, Departure, OldDock, Manifests, Status),
    find_new_assignment(VId, Assignments, OldDock, NewDock),
    UpdatedVessel = vessel_visit(VId, IMO, Arrival, Departure, NewDock, Manifests, Status),
    apply_assignments(Rest, Assignments, UpdatedRest).

% find_new_assignment(+VesselId, +Assignments, +DefaultDock, -NewDock)
find_new_assignment(VId, Assignments, _, NewDock) :-
    member(assignment(VId, NewDock), Assignments), !.
find_new_assignment(_, _, DefaultDock, DefaultDock).

% identify_reassignments(+OriginalVisits, +NewAssignments, -Reassignments)
% Identify which vessels need to be reassigned
identify_reassignments(OriginalVisits, NewAssignments, Reassignments) :-
    findall(
        reassignment(VId, OrigDock, NewDock, "Dock rebalancing for optimization"),
        (
            member(assignment(VId, NewDock), NewAssignments),
            member(vessel_visit(VId, _, _, _, OrigDock, _, _), OriginalVisits),
            OrigDock \= NewDock
        ),
        Reassignments
    ).

% ========================================================================
% Utility Predicates
% ========================================================================

% calculate_improvement(+OriginalDelay, +ProposedDelay, -Improvement)
% Calculate improvement percentage without if-then-else
calculate_improvement(0, _, 0).
calculate_improvement(OriginalDelay, ProposedDelay, Improvement) :-
    OriginalDelay > 0,
    Improvement is ((OriginalDelay - ProposedDelay) / OriginalDelay) * 100.

% calculate_processing_time(+TotalContainers, +CraneCount, -ProcessingTime)
% Calculate processing time based on crane availability
calculate_processing_time(TotalContainers, 0, ProcessingTime) :-
    ProcessingTime is TotalContainers / 10.
calculate_processing_time(TotalContainers, CraneCount, ProcessingTime) :-
    CraneCount > 0,
    ProcessingTime is TotalContainers / (CraneCount * 10).

% default_if_var(+Value, +Default, -Result)
% Return Default if Value is uninstantiated variable, otherwise return Value
default_if_var(Value, _, Value) :- nonvar(Value).
default_if_var(Value, Default, Default) :- var(Value).

% vessel_dock_compatible(+VesselId, +DockId)
% Check if vessel characteristics are compatible with dock constraints
% This predicate should be asserted dynamically based on vessel/dock data
% For now, we use a permissive default that allows all combinations
% In production, this should check:
% - Vessel length vs dock length
% - Vessel draft vs dock depth
% - Vessel type vs dock allowed types
% - Hazardous cargo vs dock certifications
vessel_dock_compatible(_, _).

% calculate_dock_utilization(+VesselVisits, +DockId, -Utilization)
% Calculate current utilization percentage for a specific dock
calculate_dock_utilization(VesselVisits, DockId, Utilization) :-
    findall(ContainerCount, (
        member(vessel_visit(_, _, _, _, DockId, Manifests, _), VesselVisits),
        aggregate_all(sum(C), (
            member(manifest(_, Containers), Manifests),
            length(Containers, C)
        ), ContainerCount)
    ), Counts),
    sum_list(Counts, TotalContainers),
    % Assume dock capacity (would need to be provided)
    Capacity = 1000,
    Utilization is (TotalContainers / Capacity) * 100.

% estimate_delay(+ContainerCount, +CraneCount, -Delay)
% Estimate processing delay in hours based on container count and crane availability
estimate_delay(ContainerCount, CraneCount, Delay) :-
    CraneCount > 0,
    ContainersPerHourPerCrane = 10,
    Delay is ContainerCount / (CraneCount * ContainersPerHourPerCrane).
estimate_delay(ContainerCount, 0, Delay) :-
    Delay is ContainerCount / 10. % Default processing rate

% performance_metrics(+VesselVisits, +Docks, -Metrics)
% Public interface for calculating performance metrics
performance_metrics(VesselVisits, Docks, Metrics) :-
    calculate_performance_metrics(VesselVisits, Docks, Metrics).

