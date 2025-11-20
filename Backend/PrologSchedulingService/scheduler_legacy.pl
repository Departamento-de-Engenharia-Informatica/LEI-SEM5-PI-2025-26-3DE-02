% =============================================================================
% Optimal Vessel Scheduling Algorithm (Legacy/Alternative)
% =============================================================================
% This module implements an optimal scheduling algorithm using permutation.
% It respects the same constraints as the heuristic scheduler:
% 1. Single dock per vessel (pre-assigned).
% 2. Staff operational windows.
% 3. Resource availability (Crane, Staff, Storage).
% 4. Minimizes Total Delay (Departure - DesiredDeparture).
% =============================================================================

:- use_module(library(lists)).

% Dynamic predicates expected from server.pl (or loaded context)
:- dynamic vessel/8.
:- dynamic available_dock/2.
:- dynamic available_crane/4.
:- dynamic available_staff/4.
:- dynamic available_storage/2.

% Local dynamic predicate for optimization
:- dynamic shortest_delay/2.

% =============================================================================
% 1. HELPER PREDICATES (Copied/Adapted from heuristic_scheduler.pl)
% =============================================================================
% (Movidos para scheduler_common.pl)

% =============================================================================
% 2. OPTIMAL SCHEDULER LOGIC
% =============================================================================

% Main entry point
find_optimal_schedule(OptimalAllocations, MinDelay) :-
    find_optimal_schedule('Monday', OptimalAllocations, MinDelay).

find_optimal_schedule(Day, _OptimalAllocations, _MinDelay) :-
    % Initialize best solution with a very high delay
    retractall(shortest_delay(_,_)),
    asserta(shortest_delay([], 1000000)),
    
    % Get all vessels
    findall(vessel(Id, Arr, Dep, UC, LC, UH, LH, Dock), 
            vessel(Id, Arr, Dep, UC, LC, UH, LH, Dock), 
            Vessels),
            
    % Try all permutations
    permutation(Vessels, SeqVessels),
    
    schedule_sequence(SeqVessels, Day, [], 0, Allocations, TotalDelay),
    
    % Update best solution
    update_best_solution(Allocations, TotalDelay),
    
    fail.

find_optimal_schedule(_, OptimalAllocations, MinDelay) :-
    shortest_delay(OptimalAllocations, MinDelay),
    MinDelay < 1000000.

update_best_solution(Allocations, TotalDelay) :-
    shortest_delay(_, CurrentMin),
    TotalDelay < CurrentMin,
    retract(shortest_delay(_,_)),
    asserta(shortest_delay(Allocations, TotalDelay)).

% Schedule a sequence of vessels
% schedule_sequence(Vessels, Day, CurrentAllocations, CurrentDelay, FinalAllocations, FinalDelay)
schedule_sequence([], _, Alloc, Delay, Alloc, Delay).
schedule_sequence([Vessel|Rest], Day, Alloc, Delay, FinalAlloc, FinalDelay) :-
    % Pruning: if current delay already exceeds best found, stop
    shortest_delay(_, BestDelay),
    Delay < BestDelay,
    
    % Find best slot for this vessel
    find_best_slot_for_vessel(Vessel, Day, Alloc, SlotAlloc, SlotDelay),
    
    NewDelay is Delay + SlotDelay,
    append(SlotAlloc, Alloc, NewAlloc),
    
    schedule_sequence(Rest, Day, NewAlloc, NewDelay, FinalAlloc, FinalDelay).

% Find the earliest valid slot for a vessel
find_best_slot_for_vessel(vessel(VesselId, ETA, DesiredDeparture, UnloadContainers, LoadContainers, _, _, AssignedDockId), Day, Allocations, SlotAlloc, Delay) :-
    TotalContainers is UnloadContainers + LoadContainers,
    
    % Search for start time from ETA upwards
    % We limit the search horizon to avoid infinite loops (e.g., ETA + 48 hours)
    MaxStart is ETA + 48,
    between(ETA, MaxStart, Start),
    
    % Try to find resources for this Start time
    % We need to determine Duration based on a chosen Crane
    available_crane(CraneId, _, RequiredQuals, Capacity),
    (   TotalContainers > 0, Capacity > 0
    ->  Duration is max(1, ceiling(TotalContainers / Capacity))
    ;   Duration = 1
    ),
    
    End is Start + Duration,
    
    % Check resources
    check_dock_available(AssignedDockId, Start, End, Allocations),
    check_crane_available(CraneId, Start, End, Allocations),
    
    % Find qualified staff
    available_staff(StaffId, _, StaffQuals, StaffWindows),
    staff_has_qualifications(StaffQuals, RequiredQuals),
    staff_within_availability_window(Start, End, Day, StaffWindows),
    check_staff_available(StaffId, Start, End, Allocations),
    
    % Find storage
    (   available_storage(StorageId, _),
        check_storage_available(StorageId, Start, End, Allocations)
    ->  true
    ;   StorageId = 'STORAGE-DEFAULT'
    ),
    
    % If we got here, we found a valid slot!
    % Calculate delay
    (   End > DesiredDeparture
    ->  Delay is End - DesiredDeparture
    ;   Delay = 0
    ),
    
    % Create allocation entries
    SlotAlloc = [
        alloc(VesselId, AssignedDockId, CraneId, StaffId, StorageId, Start, End),
        alloc(dock, AssignedDockId, Start, End),
        alloc(crane, CraneId, Start, End),
        alloc(staff, StaffId, Start, End),
        alloc(storage, StorageId, Start, End)
    ],
    !. % Cut to stop searching for later slots for THIS vessel in THIS sequence step
