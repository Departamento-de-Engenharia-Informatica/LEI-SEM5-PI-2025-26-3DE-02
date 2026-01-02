% ========================================================================
% Dock Rebalancing Algorithm for US 4.3.3
% ========================================================================
% This module implements a dock rebalancing algorithm that optimizes
% the distribution of approved vessel visit notifications across
% available docks to minimize expected vessel departure delays.
%
% The algorithm considers:
% - Vessel operation time (fixed 1 hour per vessel visit)
% - Dock physical constraints (length, depth, draft)
% - Crane availability at each dock
% - Current dock utilization and congestion
% - Vessel-dock compatibility from database (IMO vessel records, dock specifications)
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
:- use_module(library(http/http_client)).

% Dynamic facts for vessel-dock compatibility (asserted from database)
:- dynamic vessel_dock_compatible/2.
:- dynamic vessel_details/4.        % vessel_details(VesselId, Length, Draft, Type)
:- dynamic dock_constraints/4.       % dock_constraints(DockId, MaxLength, MaxDraft, AllowedTypes)

% ========================================================================
% Main Rebalancing Predicate
% ========================================================================

% rebalance_docks(+VesselVisits, +Docks, -RebalanceResult)
% Main entry point for dock rebalancing
% VesselVisits: List of vessel visit records with current dock assignments
% Docks: List of available docks with their capacities and crane counts
% RebalanceResult: Structure containing original and proposed allocations
rebalance_docks(VesselVisits, Docks, Result) :-
    format(user_error, '[REBALANCER] Step 1: Loading vessel-dock compatibility~n', []),
    safe_load_compatibility(VesselVisits, Docks),
    
    format(user_error, '[REBALANCER] Step 2: Calculating current allocations~n', []),
    length(VesselVisits, VCount),
    length(Docks, DCount),
    format(user_error, '[DEBUG] Processing ~w vessels and ~w docks~n', [VCount, DCount]),
    safe_calculate_allocations(VesselVisits, Docks, OriginalAllocations),
    
    format(user_error, '[REBALANCER] Step 3: Calculating performance metrics~n', []),
    safe_calculate_metrics(VesselVisits, Docks, OriginalMetrics),
    
    format(user_error, '[REBALANCER] Step 4: Optimizing dock assignments~n', []),
    safe_optimize_assignments(VesselVisits, Docks, NewAssignments),
    
    format(user_error, '[REBALANCER] Step 5: Applying new assignments~n', []),
    % Calculate proposed state metrics
    apply_assignments(VesselVisits, NewAssignments, UpdatedVisits),
    format(user_error, '[REBALANCER] Step 6: Calculating proposed allocations~n', []),
    calculate_current_allocations(UpdatedVisits, Docks, ProposedAllocations),
    format(user_error, '[REBALANCER] Step 7: Calculating proposed metrics~n', []),
    calculate_performance_metrics(UpdatedVisits, Docks, ProposedMetrics),
    
    format(user_error, '[REBALANCER] Step 8: Identifying reassignments~n', []),
    % Identify reassignments
    identify_reassignments(VesselVisits, NewAssignments, Reassignments),
    
    format(user_error, '[REBALANCER] Step 9: Calculating improvement~n', []),
    % Calculate improvement
    OriginalMetrics = metrics(OriginalDelay, _, _, _),
    ProposedMetrics = metrics(ProposedDelay, _, _, _),
    calculate_improvement(OriginalDelay, ProposedDelay, Improvement),
    
    format(user_error, '[REBALANCER] Step 10: Building result~n', []),
    % Build result
    Result = rebalance_result(
        OriginalAllocations,
        ProposedAllocations,
        Reassignments,
        OriginalMetrics,
        ProposedMetrics,
        Improvement
    ),
    format(user_error, '[REBALANCER] Rebalancing completed successfully!~n', []).

% ========================================================================
% Optimization Algorithm
% ========================================================================

% optimize_dock_assignments(+VesselVisits, +Docks, -NewAssignments)
% Uses a greedy algorithm with local optimization to reassign vessels
% STARTS with current assignments and tries to IMPROVE, not rebuild from scratch
optimize_dock_assignments(VesselVisits, Docks, NewAssignments) :-
    format(user_error, '[REBALANCER] Starting optimization...~n', []),
    length(VesselVisits, VCount),
    length(Docks, DCount),
    format(user_error, '[REBALANCER] Processing ~w vessels across ~w docks~n', [VCount, DCount]),
    
    % Start with CURRENT assignments (extract from VesselVisits)
    findall(
        assignment(VId, CurrentDock),
        member(vessel_visit(VId, _, _, _, CurrentDock, _, _), VesselVisits),
        CurrentAssignments
    ),
    
    % Try to improve assignments by moving overloaded vessels to less loaded docks
    improve_assignments(VesselVisits, Docks, CurrentAssignments, NewAssignments),
    
    length(NewAssignments, ACount),
    format(user_error, '[REBALANCER] Generated ~w assignments~n', [ACount]).

% improve_assignments(+VesselVisits, +Docks, +CurrentAssignments, -ImprovedAssignments)
% Try to balance by PRIORITIZING high-crane docks (minimize total delay)
improve_assignments(_VesselVisits, Docks, CurrentAssignments, ImprovedAssignments) :-
    % Sort docks by crane count (highest first) to prioritize filling them
    findall(
        dock_info(DockId, CraneCount, Name),
        member(dock(DockId, _, CraneCount, Name), Docks),
        DockInfos
    ),
    format(user_error, '[REBALANCER] Found ~w docks~n', [DockInfos]),
    sort(2, @>=, DockInfos, SortedByCranes),
    
    format(user_error, '[REBALANCER] Dock crane counts (sorted): ~w~n', [SortedByCranes]),
    
    % Redistribute all vessels optimally by crane count
    findall(VId, member(assignment(VId, _), CurrentAssignments), AllVesselIds),
    length(AllVesselIds, VCount),
    format(user_error, '[REBALANCER] Allocating ~w vessels to docks~n', [VCount]),
    
    % Allocate vessels to docks prioritizing high-crane docks
    allocate_to_high_crane_docks(AllVesselIds, SortedByCranes, [], ImprovedAssignments),
    
    format(user_error, '[REBALANCER] Allocation completed~n', []).

% allocate_to_high_crane_docks(+Vessels, +SortedDocks, +Acc, -Assignments)
% Distribute vessels across docks, filling high-crane docks first
allocate_to_high_crane_docks([], _, Assignments, Assignments) :- 
    format(user_error, '[REBALANCER] All vessels allocated~n', []),
    !.
allocate_to_high_crane_docks(Vessels, [], Acc, FinalAssignments) :- 
    % No more docks - assign remaining vessels to first dock as fallback
    !,
    length(Vessels, RemCount),
    format(user_error, '[REBALANCER] WARNING: ~w vessels unallocated, using fallback~n', [RemCount]),
    % Find any dock from Acc or use DOCK-1 as fallback
    find_fallback_dock(Acc, FallbackDock),
    findall(assignment(VId, FallbackDock), member(VId, Vessels), FallbackAssignments),
    append(Acc, FallbackAssignments, FinalAssignments).

% Case 1: Can add vessels to this dock
allocate_to_high_crane_docks(Vessels, [dock_info(DockId, CraneCount, _)|RestDocks], Acc, FinalAssignments) :-
    Vessels \= [],
    IdealCount is max(1, CraneCount),
    findall(_, member(assignment(_, DockId), Acc), CurrentOnDock),
    length(CurrentOnDock, CurrentCount),
    CanAdd is IdealCount - CurrentCount,
    CanAdd > 0,
    !,
    % Take up to CanAdd vessels
    length(Vessels, VCount),
    ToAdd is min(CanAdd, VCount),
    length(VesselsToAdd, ToAdd),
    append(VesselsToAdd, RemainingVessels, Vessels),
    % Create assignments for these vessels
    findall(assignment(VId, DockId), member(VId, VesselsToAdd), NewAssignments),
    append(Acc, NewAssignments, UpdatedAcc),
    format(user_error, '[REBALANCER] Assigning ~w vessels to ~w (~w cranes)~n', 
           [ToAdd, DockId, CraneCount]),
    allocate_to_high_crane_docks(RemainingVessels, RestDocks, UpdatedAcc, FinalAssignments).

% Case 2: Cannot add vessels to this dock (full or no vessels left)
allocate_to_high_crane_docks(Vessels, [dock_info(DockId, _, _)|RestDocks], Acc, FinalAssignments) :-
    format(user_error, '[REBALANCER] Dock ~w full, moving to next dock~n', [DockId]),
    allocate_to_high_crane_docks(Vessels, RestDocks, Acc, FinalAssignments).

% find_fallback_dock(+Assignments, -DockId)
% Extract a dock ID from existing assignments, or use DOCK-1
find_fallback_dock([], 'DOCK-1') :- !.
find_fallback_dock([assignment(_, DockId)|_], DockId) :- !.
find_fallback_dock([_|Rest], DockId) :- find_fallback_dock(Rest, DockId).


% rebalance_from_overloaded(+VesselVisits, +Docks, +SortedUtils, +CurrentAssignments, -NewAssignments)
rebalance_from_overloaded(_, _, [], Assignments, Assignments) :- !.
% Case 1: Dock is overloaded (more than 2 vessels)
rebalance_from_overloaded(VesselVisits, Docks, [util(DockId, Util, VCount)|RestUtils], CurrentAssignments, FinalAssignments) :-
    VCount > 2,
    !,
    format(user_error, '[REBALANCER] ~w is overloaded (~w vessels, ~w% util), trying to rebalance~n', [DockId, VCount, Util]),
    % Find vessels on this dock
    findall(VId, member(assignment(VId, DockId), CurrentAssignments), VesselsOnDock),
    % Calculate how many to keep based on dock cranes
    member(dock(DockId, _, DockCranes, _), Docks),
    % Keep vessels based on crane count
    determine_keep_count(DockCranes, KeepCount),
    % Only move excess vessels
    ExcessCount is VCount - KeepCount,
    move_excess_vessels(ExcessCount, VesselsOnDock, KeepCount, DockId, Docks, CurrentAssignments, UpdatedAssignments),
    % Continue with remaining docks
    rebalance_from_overloaded(VesselVisits, Docks, RestUtils, UpdatedAssignments, FinalAssignments).

% Case 2: Dock is not overloaded
rebalance_from_overloaded(VesselVisits, Docks, [_|RestUtils], CurrentAssignments, FinalAssignments) :-
    rebalance_from_overloaded(VesselVisits, Docks, RestUtils, CurrentAssignments, FinalAssignments).

% determine_keep_count(+DockCranes, -KeepCount)
% Determine how many vessels to keep based on crane count
determine_keep_count(DockCranes, 3) :- DockCranes >= 3, !.
determine_keep_count(DockCranes, 2) :- DockCranes >= 2, !.
determine_keep_count(_, 1).

% move_excess_vessels(+ExcessCount, +VesselsOnDock, +KeepCount, +DockId, +Docks, +Assignments, -Updated)
% Move excess vessels if ExcessCount > 0
move_excess_vessels(ExcessCount, VesselsOnDock, KeepCount, DockId, Docks, CurrentAssignments, UpdatedAssignments) :-
    ExcessCount > 0,
    !,
    % Take only the excess vessels to move
    length(VesselsToMove, ExcessCount),
    append(VesselsToMove, _, VesselsOnDock),
    format(user_error, '[REBALANCER] Keeping ~w vessels on ~w, moving ~w excess~n', 
           [KeepCount, DockId, ExcessCount]),
    % Try to move excess vessels to better docks
    move_vessels_to_better_docks(VesselsToMove, Docks, DockId, CurrentAssignments, UpdatedAssignments).

% No excess vessels to move
move_excess_vessels(_, _, _, _, _, Assignments, Assignments).

% move_vessels_to_better_docks(+Vessels, +Docks, +SourceDock, +Assignments, -UpdatedAssignments)
move_vessels_to_better_docks([], _, _, Assignments, Assignments) :- !.
% Case 1: Better dock found
move_vessels_to_better_docks([VId|RestVessels], Docks, SourceDock, Assignments, FinalAssignments) :-
    find_better_dock(VId, SourceDock, Docks, Assignments, BetterDock),
    !,
    format(user_error, '[REBALANCER] Moving ~w from ~w to ~w~n', [VId, SourceDock, BetterDock]),
    % Update assignment
    select(assignment(VId, SourceDock), Assignments, TempAssignments),
    UpdatedAssignments = [assignment(VId, BetterDock)|TempAssignments],
    % Continue with remaining vessels
    move_vessels_to_better_docks(RestVessels, Docks, SourceDock, UpdatedAssignments, FinalAssignments).

% Case 2: No better dock found, keep current assignment
move_vessels_to_better_docks([_|RestVessels], Docks, SourceDock, Assignments, FinalAssignments) :-
    move_vessels_to_better_docks(RestVessels, Docks, SourceDock, Assignments, FinalAssignments).

% find_better_dock(+VesselId, +CurrentDock, +Docks, +Assignments, -BetterDock)
% Find a dock that MINIMIZES DELAY (more cranes = less delay) while balancing load
find_better_dock(VesselId, CurrentDock, Docks, Assignments, BetterDock) :-
    % Get current dock cranes
    member(dock(CurrentDock, _, CurrentCranes, _), Docks),
    
    % Find docks that would REDUCE delay (more cranes or less load)
    findall(
        score(Score, Load, DockId),
        (   member(dock(DockId, _, DockCranes, _), Docks),
            DockId \= CurrentDock,
            vessel_dock_compatible(VesselId, DockId),
            findall(_, member(assignment(_, DockId), Assignments), DockVessels),
            length(DockVessels, Load),
            % Only move if dock has capacity (< 3 vessels) OR has MORE cranes
            check_dock_suitable(Load, DockCranes, CurrentCranes),
            % Calculate delay for this dock
            calculate_delay_per_vessel(DockCranes, DelayPerVessel),
            % Score = delay impact + load penalty
            % Lower score = better (prioritize more cranes and less load)
            Score is (DelayPerVessel * 100) + (Load * 10)
        ),
        BetterDocks
    ),
    
    % Sort by score (lowest = best) and pick the best dock
    BetterDocks \= [],
    sort(BetterDocks, [score(_, _, BetterDock)|_]).

% check_dock_suitable(+Load, +DockCranes, +CurrentCranes)
% Check if dock is suitable (has capacity OR more cranes)
check_dock_suitable(Load, _, _) :- Load < 3, !.
check_dock_suitable(_, DockCranes, CurrentCranes) :- DockCranes > CurrentCranes.

% calculate_delay_per_vessel(+CraneCount, -DelayPerVessel)
calculate_delay_per_vessel(0, 1.0) :- !.
calculate_delay_per_vessel(CraneCount, DelayPerVessel) :-
    CraneCount > 0,
    DelayPerVessel is 1.0 / CraneCount.

% balanced_allocation(+Vessels, +Docks, +Acc, -Assignments)
% Allocate vessels to docks using balanced workload distribution
balanced_allocation([], _, Assignments, Assignments).
balanced_allocation([Vessel|Rest], Docks, Acc, Assignments) :-
    Vessel = vessel_visit(VesselId, _, _ArrivalTime, _DepartureTime, _, _, _),
    
    % Fixed operation time: 1 hour per vessel (single crane mode)
    OperationTime = 1.0,
    
    % Find best dock for this vessel
    find_best_dock(VesselId, OperationTime, Docks, Acc, BestDock),
    
    % Add assignment
    NewAcc = [assignment(VesselId, BestDock)|Acc],
    
    % Continue with remaining vessels
    balanced_allocation(Rest, Docks, NewAcc, Assignments).

% find_best_dock(+VesselId, +OperationTime, +Docks, +CurrentAssignments, -BestDock)
% Find the dock that minimizes congestion and delay while respecting vessel-dock compatibility
find_best_dock(VesselId, OperationTime, Docks, Assignments, BestDock) :-
    format(user_error, '[REBALANCER] Finding best dock for ~w~n', [VesselId]),
    findall(
        score(Score, DockId),
        (
            member(dock(DockId, _Capacity, CraneCount, _), Docks),
            % Check vessel-dock compatibility (vessel characteristics vs dock constraints)
            check_and_log_compatibility(VesselId, DockId),
            % Calculate score for this dock
            calculate_dock_score(DockId, OperationTime, CraneCount, Assignments, Score),
            format(user_error, '  ~w score for ~w: ~w~n', [VesselId, DockId, Score])
        ),
        Scores
    ),
    format(user_error, '  Found ~w compatible docks~n', [length(Scores)]),
    length(Scores, NumScores),
    format(user_error, '  Actually ~w compatible docks~n', [NumScores]),
    % Select dock with best (lowest) score
    select_best_dock(Scores, BestDock).

% check_and_log_compatibility(+VesselId, +DockId)
% Check compatibility and log result
check_and_log_compatibility(VesselId, DockId) :-
    vessel_dock_compatible(VesselId, DockId),
    !,
    format(user_error, '  ~w compatible with ~w~n', [VesselId, DockId]).

check_and_log_compatibility(VesselId, DockId) :-
    format(user_error, '  ~w NOT compatible with ~w~n', [VesselId, DockId]),
    fail.

% select_best_dock(+Scores, -BestDock)
% Select best dock from scores - takes first element after sorting
select_best_dock([score(_, BestDock)|_], BestDock) :- !.
select_best_dock(Scores, BestDock) :-
    Scores \= [],
    sort(Scores, [score(_, BestDock)|_]).


% calculate_dock_score(+DockId, +OperationTime, +CraneCount, +Assignments, -Score)
% Calculate a score for assigning a vessel to a dock (lower is better)
calculate_dock_score(DockId, OperationTime, CraneCount, Assignments, Score) :-
    % Count operation hours already assigned to this dock
    findall(OpTime, (
        member(assignment(_, DockId), Assignments),
        % Each vessel takes 1 hour (fixed)
        OpTime = 1.0
    ), OpTimes),
    sum_list(OpTimes, CurrentWorkload),
    TotalWorkload is CurrentWorkload + OperationTime,
    
    % Calculate utilization based on 24-hour daily operational capacity
    MaxCapacity = 24,
    Utilization is TotalWorkload / MaxCapacity,
    
    % Calculate processing time based on cranes
    calculate_processing_time_hours(TotalWorkload, CraneCount, ProcessingTime),
    
    % Prefer moderate utilization (50-80%)
    TargetUtil = 0.65,
    UtilizationPenalty is abs(Utilization - TargetUtil) * 100,
    
    % Final score (lower is better)
    Score is UtilizationPenalty + ProcessingTime.

% calculate_processing_time_hours(+Workload, +CraneCount, -ProcessingTime)
% Calculate processing time based on crane count (without if-then-else)
calculate_processing_time_hours(Workload, 0, Workload).
calculate_processing_time_hours(Workload, CraneCount, ProcessingTime) :-
    CraneCount > 0,
    ProcessingTime is Workload / CraneCount.

% ========================================================================
% Metrics Calculation
% ========================================================================

% calculate_current_allocations(+VesselVisits, +Docks, -Allocations)
% Calculate current dock allocations based on operation hours
calculate_current_allocations(VesselVisits, Docks, Allocations) :-
    findall(
        allocation(DockId, DockName, VesselIds, TotalHours, Utilization),
        (
            member(dock(DockId, _Capacity, _CraneCount, DockName), Docks),
            findall(VId, (
                member(vessel_visit(VId, _, _, _, DockId, _, _), VesselVisits)
            ), VesselIds),
            % Calculate total operation hours for this dock (1 hour per vessel)
            length(VesselIds, VesselCount),
            TotalHours is VesselCount * 1.0,
            % Calculate utilization based on 24-hour daily capacity
            MaxCapacity = 24,
            Utilization is (TotalHours / MaxCapacity) * 100
        ),
        Allocations
    ).

% calculate_performance_metrics(+VesselVisits, +Docks, -Metrics)
% Calculate overall performance metrics based on operation hours
calculate_performance_metrics(VesselVisits, Docks, Metrics) :-
    % Calculate total expected delay based on PARALLEL processing capability
    % Delay = queue time when vessels must wait for cranes to become available
    findall(DockDelay, (
        member(dock(DockId, _, CraneCount, _), Docks),
        findall(_, member(vessel_visit(_, _, _, _, DockId, _, _), VesselVisits), VesselsOnDock),
        length(VesselsOnDock, VesselCount),
        % Calculate delay for this dock based on queueing
        calculate_dock_delay(VesselCount, CraneCount, DockDelay)
    ), Delays),
    sum_list(Delays, TotalDelay),
    
    % Calculate average utilization
    length(Docks, DockCount),
    calculate_average_utilization(VesselVisits, Docks, DockCount, AvgUtil),
    
    % Count overloaded and underutilized docks
    calculate_current_allocations(VesselVisits, Docks, Allocations),
    count_overloaded_docks(Allocations, Overloaded),
    count_underutilized_docks(Allocations, Underutilized),
    
    Metrics = metrics(TotalDelay, AvgUtil, Overloaded, Underutilized).

% calculate_dock_delay(+VesselCount, +CraneCount, -DockDelay)
% Calculate delay based on queueing theory
% If vessels <= cranes, no delay (all processed in parallel in 1 hour)
% If vessels > cranes, delay = ceiling(vessels / cranes) hours
calculate_dock_delay(VesselCount, 0, VesselCount) :- !.
calculate_dock_delay(VesselCount, CraneCount, 0) :-
    CraneCount > 0,
    VesselCount =< CraneCount,
    !.
calculate_dock_delay(VesselCount, CraneCount, DockDelay) :-
    CraneCount > 0,
    VesselCount > CraneCount,
    MaxTime is ceiling(VesselCount / CraneCount),
    DockDelay is (MaxTime - 1) * CraneCount.

% calculate_vessel_delay(+OperationTime, +CraneCount, -Delay)
% Calculate delay based on crane count without if-then-else
calculate_vessel_delay(OperationTime, 0, OperationTime).
calculate_vessel_delay(OperationTime, CraneCount, Delay) :-
    CraneCount > 0,
    Delay is OperationTime / CraneCount.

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

% default_if_var(+Value, +Default, -Result)
% Return Default if Value is uninstantiated variable, otherwise return Value
default_if_var(Value, _, Value) :- nonvar(Value).
default_if_var(Value, Default, Default) :- var(Value).

% ========================================================================
% Database Integration Predicates
% ========================================================================

% webapi_base_url(-URL)
% Get the backend API base URL from environment or default
webapi_base_url(URL) :-
    catch(getenv('BACKEND_URL', URL), _, fail), !.
webapi_base_url('http://localhost:5000').

% http_get_with_auth(+URL, -JSON, -Code)
% Perform HTTP GET with optional authentication
http_get_with_auth(URL, JSON, Code) :-
    http_get(URL, JSON, [json_object(dict), status_code(Code)]).

% fetch_vessel_details_from_db(+ImoNumber, -Length, -Draft, -Type)
% Fetch vessel characteristics from backend API
fetch_vessel_details_from_db(ImoNum, Length, Draft, Type) :-
    webapi_base_url(Base),
    format(atom(URL), '~w/api/vessel-records/~w', [Base, ImoNum]),
    http_get_with_auth(URL, VesselData, Code),
    Code >= 200, Code < 300,
    extract_vessel_characteristics(VesselData, Length, Draft, Type).

% extract_vessel_characteristics(+VesselData, -Length, -Draft, -Type)
extract_vessel_characteristics(VesselData, Length, Draft, Type) :-
    get_vessel_measurements(VesselData, Length, Draft),
    get_vessel_type(VesselData, Type).

% get_vessel_measurements(+VesselData, -Length, -Draft)
get_vessel_measurements(VesselData, Length, Draft) :-
    (get_dict(measurements, VesselData, Measurements) ; get_dict('Measurements', VesselData, Measurements)),
    (get_dict(length, Measurements, Length) ; get_dict('Length', Measurements, Length)),
    (get_dict(draft, Measurements, Draft) ; get_dict('Draft', Measurements, Draft)).

% get_vessel_type(+VesselData, -Type)
get_vessel_type(VesselData, TypeName) :-
    (get_dict(vesselType, VesselData, TypeData) ; get_dict('VesselType', VesselData, TypeData)),
    (get_dict(name, TypeData, TypeName) ; get_dict('Name', TypeData, TypeName)).

% fetch_dock_constraints_from_db(+DockId, -MaxLength, -MaxDraft, -AllowedTypes)
% Fetch dock constraints from backend API
fetch_dock_constraints_from_db(DockId, MaxLength, MaxDraft, AllowedTypes) :-
    atom_string(DockId, DockIdStr),
    re_matchsub("DOCK-(?<id>\\d+)", DockIdStr, Sub, []),
    get_dict(id, Sub, DockNumStr),
    atom_number(DockNumStr, DockNum),
    webapi_base_url(Base),
    format(atom(URL), '~w/api/dock/~w', [Base, DockNum]),
    http_get_with_auth(URL, DockData, Code),
    Code >= 200, Code < 300,
    extract_dock_constraints(DockData, MaxLength, MaxDraft, AllowedTypes).

% extract_dock_constraints(+DockData, -MaxLength, -MaxDraft, -AllowedTypes)
extract_dock_constraints(DockData, MaxLength, MaxDraft, AllowedTypes) :-
    (get_dict(length, DockData, MaxLength) ; get_dict('Length', DockData, MaxLength)),
    (get_dict(maxDraft, DockData, MaxDraft) ; get_dict('MaxDraft', DockData, MaxDraft)),
    extract_allowed_types(DockData, AllowedTypes).

% extract_allowed_types(+DockData, -AllowedTypes)
extract_allowed_types(DockData, AllowedTypes) :-
    (get_dict(allowedVesselTypes, DockData, TypesList) ; get_dict('AllowedVesselTypes', DockData, TypesList)),
    is_list(TypesList),
    extract_type_names(TypesList, AllowedTypes).
extract_allowed_types(_, []).

% extract_type_names(+TypesList, -Names)
extract_type_names([], []).
extract_type_names([TypeData|Rest], [Name|RestNames]) :-
    (get_dict(name, TypeData, Name) ; get_dict('Name', TypeData, Name)),
    extract_type_names(Rest, RestNames).
extract_type_names([_|Rest], Names) :-
    extract_type_names(Rest, Names).

% vessel_fits_dock(+VesselLength, +VesselDraft, +VesselType, +MaxLength, +MaxDraft, +AllowedTypes)
% Check if vessel physical characteristics fit dock constraints
vessel_fits_dock(VesselLength, VesselDraft, VesselType, MaxLength, MaxDraft, AllowedTypes) :-
    VesselLength =< MaxLength,
    VesselDraft =< MaxDraft,
    check_type_compatibility(VesselType, AllowedTypes).

% check_type_compatibility(+VesselType, +AllowedTypes)
% Empty list means all types allowed
check_type_compatibility(_, []).
check_type_compatibility(VesselType, AllowedTypes) :-
    AllowedTypes \= [],
    member(VesselType, AllowedTypes).

% load_vessel_dock_compatibility(+VesselVisits, +Docks)
% Load vessel-dock compatibility from database and assert facts
% Case 1: Facts already exist
load_vessel_dock_compatibility(_VesselVisits, _Docks) :-
    vessel_dock_compatible(_, _),
    !,
    format(user_error, '[REBALANCER] Loading vessel-dock compatibility...~n', []),
    findall(_, vessel_dock_compatible(_,_), AllCompat),
    length(AllCompat, CCount),
    format(user_error, '[REBALANCER] Using existing ~w vessel_dock_compatible facts~n', [CCount]).

% Case 2: No existing facts, need to create
load_vessel_dock_compatibility(VesselVisits, Docks) :-
    format(user_error, '[REBALANCER] Loading vessel-dock compatibility...~n', []),
    format(user_error, '[REBALANCER] No existing facts, creating permissive fallback~n', []),
    create_compatibility_facts(VesselVisits, Docks),
    findall(_, vessel_dock_compatible(_,_), AllCompat2),
    length(AllCompat2, CCount2),
    format(user_error, '[REBALANCER] Created ~w vessel_dock_compatible facts~n', [CCount2]).

% create_compatibility_facts(+VesselVisits, +Docks)
% Try to fetch from database, or use permissive fallback
create_compatibility_facts(VesselVisits, Docks) :-
    catch(
        (forall(
            member(vessel_visit(VesselId, ImoNum, _, _, _, _, _), VesselVisits),
            assert_vessel_compatibility(VesselId, ImoNum, Docks)
        )),
        _,
        create_permissive_fallback(VesselVisits, Docks)
    ).

% create_permissive_fallback(+VesselVisits, +Docks)
% Assume all vessels compatible with all docks
create_permissive_fallback(VesselVisits, Docks) :-
    forall(
        (member(vessel_visit(VesselId, _, _, _, _, _, _), VesselVisits),
         member(dock(DockId, _, _, _), Docks)),
        assertz(vessel_dock_compatible(VesselId, DockId))
    ).

% assert_vessel_compatibility(+VesselId, +ImoNum, +Docks)
% Fetch vessel details and assert compatibility with compatible docks
assert_vessel_compatibility(VesselId, ImoNum, Docks) :-
    catch(
        fetch_vessel_details_from_db(ImoNum, VLength, VDraft, VType),
        _,
        fail
    ),
    assertz(vessel_details(VesselId, VLength, VDraft, VType)),
    % Check compatibility with each dock
    forall(
        (member(dock(DockId, _, _, _), Docks),
         fetch_and_check_dock_compatibility(VesselId, VLength, VDraft, VType, DockId)),
        true
    ).

% fetch_and_check_dock_compatibility(+VesselId, +VLength, +VDraft, +VType, +DockId)
fetch_and_check_dock_compatibility(VesselId, VLength, VDraft, VType, DockId) :-
    catch(
        (fetch_dock_constraints_from_db(DockId, MaxLen, MaxDraft, AllowedTypes),
         assertz(dock_constraints(DockId, MaxLen, MaxDraft, AllowedTypes)),
         vessel_fits_dock(VLength, VDraft, VType, MaxLen, MaxDraft, AllowedTypes)),
        _,
        fail
    ),
    assertz(vessel_dock_compatible(VesselId, DockId)).

% calculate_dock_utilization(+VesselVisits, +DockId, -Utilization)
% Calculate current utilization percentage for a specific dock based on operation hours
calculate_dock_utilization(VesselVisits, DockId, Utilization) :-
    findall(VId, (
        member(vessel_visit(VId, _, _, _, DockId, _, _), VesselVisits)
    ), VesselIds),
    length(VesselIds, VesselCount),
    TotalHours is VesselCount * 1.0,  % 1 hour per vessel
    MaxCapacity = 24,  % 24-hour daily operational capacity
    Utilization is (TotalHours / MaxCapacity) * 100.

% estimate_delay(+OperationTime, +CraneCount, -Delay)
% Estimate processing delay in hours based on operation time and crane availability
estimate_delay(OperationTime, 0, OperationTime).
estimate_delay(OperationTime, CraneCount, Delay) :-
    CraneCount > 0,
    Delay is OperationTime / CraneCount.

% performance_metrics(+VesselVisits, +Docks, -Metrics)
% Public interface for calculating performance metrics
performance_metrics(VesselVisits, Docks, Metrics) :-
    calculate_performance_metrics(VesselVisits, Docks, Metrics).

% ========================================================================
% Safe Wrapper Predicates (without if-then-else)
% ========================================================================

% safe_load_compatibility(+VesselVisits, +Docks)
% Safely load vessel-dock compatibility, never fails
safe_load_compatibility(VesselVisits, Docks) :-
    catch(
        load_vessel_dock_compatibility(VesselVisits, Docks),
        Error,
        format(user_error, '[ERROR] Failed to load compatibility: ~w~n', [Error])
    ), !.
safe_load_compatibility(_, _) :-
    format(user_error, '[WARN] Using default compatibility~n', []).

% safe_calculate_allocations(+VesselVisits, +Docks, -Allocations)
% Safely calculate allocations with fallback to empty list
safe_calculate_allocations(VesselVisits, Docks, Allocations) :-
    catch(
        calculate_current_allocations(VesselVisits, Docks, Allocations),
        Error,
        (   format(user_error, '[ERROR] Failed to calculate allocations: ~w~n', [Error]),
            Allocations = []
        )
    ), !.
safe_calculate_allocations(_, _, []) :-
    format(user_error, '[WARN] Using empty allocations~n', []).

% safe_calculate_metrics(+VesselVisits, +Docks, -Metrics)
% Safely calculate metrics with fallback to default metrics
safe_calculate_metrics(VesselVisits, Docks, Metrics) :-
    catch(
        calculate_performance_metrics(VesselVisits, Docks, Metrics),
        Error,
        (   format(user_error, '[ERROR] Failed to calculate metrics: ~w~n', [Error]),
            Metrics = metrics(0, 0, 0, 0)
        )
    ), !.
safe_calculate_metrics(_, _, metrics(0, 0, 0, 0)) :-
    format(user_error, '[WARN] Using default metrics~n', []).

% safe_optimize_assignments(+VesselVisits, +Docks, -NewAssignments)
% Safely optimize assignments with fallback to current assignments
safe_optimize_assignments(VesselVisits, Docks, NewAssignments) :-
    catch(
        optimize_dock_assignments(VesselVisits, Docks, NewAssignments),
        Error,
        (   format(user_error, '[ERROR] Optimization failed: ~w~n', [Error]),
            get_current_assignments(VesselVisits, NewAssignments)
        )
    ), !.
safe_optimize_assignments(VesselVisits, _, NewAssignments) :-
    format(user_error, '[WARN] Using current assignments (no optimization)~n', []),
    get_current_assignments(VesselVisits, NewAssignments).

% get_current_assignments(+VesselVisits, -Assignments)
% Extract current assignments from vessel visits
get_current_assignments(VesselVisits, Assignments) :-
    findall(
        assignment(VId, CurrentDock),
        member(vessel_visit(VId, _, _, _, CurrentDock, _, _), VesselVisits),
        Assignments
    ).
