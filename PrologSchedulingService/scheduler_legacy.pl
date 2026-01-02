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

% Main entry point with multi-crane parameter
find_optimal_schedule(MultiCrane, OptimalAllocations, MinDelay) :-
    find_optimal_schedule('Monday', MultiCrane, OptimalAllocations, MinDelay).

find_optimal_schedule(Day, MultiCrane, _OptimalAllocations, _MinDelay) :-
    % Initialize best solution with a very high delay
    retractall(shortest_delay(_,_)),
    asserta(shortest_delay([], 1000000)),

    % Get all vessels
    findall(vessel(Id, Arr, Dep, UC, LC, UH, LH, Dock),
            vessel(Id, Arr, Dep, UC, LC, UH, LH, Dock),
            Vessels),

    % Try all permutations
    permutation(Vessels, SeqVessels),

    schedule_sequence(SeqVessels, Day, MultiCrane, [], 0, Allocations, TotalDelay),

    % Update best solution
    update_best_solution(Allocations, TotalDelay),

    fail. 

find_optimal_schedule(_, _, OptimalAllocations, MinDelay) :-
    shortest_delay(OptimalAllocations, MinDelay),
    MinDelay < 1000000.

update_best_solution(Allocations, TotalDelay) :-
    shortest_delay(_CurrentAlloc, CurrentMin),
    TotalDelay < CurrentMin,
    !,
    retract(shortest_delay(_,_)),
    asserta(shortest_delay(Allocations, TotalDelay)).
    
update_best_solution(Allocations, TotalDelay) :-
    shortest_delay(CurrentAlloc, CurrentMin),
    TotalDelay =:= CurrentMin,
    prefer_alloc_by_deadline(Allocations, CurrentAlloc),
    !,
    retract(shortest_delay(_,_)),
    asserta(shortest_delay(Allocations, TotalDelay)).
    
update_best_solution(_Allocations, _TotalDelay).

% Extract the scheduled sequence of vessel ids from Allocations.
% Allocations contain entries like alloc(VesselId, ...). We ignore resource markers (dock, crane, staff, storage).
is_vessel_alloc(alloc(V,_,_,_,_,_,_)) :- 
    \+ member(V, [dock, crane, staff, storage]).

extract_seq_from_alloc(Alloc, Seq) :-
    findall(V, (member(A, Alloc), is_vessel_alloc(A), A = alloc(V,_,_,_,_,_,_)), Vs),
    reverse(Vs, Seq).  % reverse because Alloc accumulates newest first

% Prefer a new allocation over current when tie on TotalDelay:
% lexicographic comparison of sequences: at first differing position, if the two vessels
% have the same arrival time, prefer the one whose desired departure is earlier.
prefer_alloc_by_deadline(NewAlloc, CurrAlloc) :-
    extract_seq_from_alloc(NewAlloc, NewSeq),
    extract_seq_from_alloc(CurrAlloc, CurrSeq),
    prefer_sequence_by_deadline(NewSeq, CurrSeq).

prefer_sequence_by_deadline([A|_],[B|_]) :-
    A \= B,
    vessel(A, Arr, DepA, _, _, _, _, _),
    vessel(B, Arr, DepB, _, _, _, _, _),
    DepA < DepB, !.
prefer_sequence_by_deadline([A|As],[B|Bs]) :-
    A == B,
    prefer_sequence_by_deadline(As, Bs).
% If sequences exhausted or no applicable rule, fail (do not prefer).

% Schedule a sequence of vessels
% schedule_sequence(Vessels, Day, CurrentAllocations, CurrentDelay, FinalAllocations, FinalDelay)
% Schedule a sequence of vessels
schedule_sequence([], _, _, Alloc, Delay, Alloc, Delay).
schedule_sequence([Vessel|Rest], Day, MultiCrane, Alloc, Delay, FinalAlloc, FinalDelay) :-
    shortest_delay(_, BestDelay),
    Delay < BestDelay,

    find_best_slot_for_vessel(Vessel, Day, Alloc, MultiCrane, SlotAlloc, SlotDelay),

    NewDelay is Delay + SlotDelay,
    append(SlotAlloc, Alloc, NewAlloc),

    schedule_sequence(Rest, Day, MultiCrane, NewAlloc, NewDelay, FinalAlloc, FinalDelay).

% Find the earliest valid slot for a vessel with multi-crane support
find_best_slot_for_vessel(vessel(VesselId, ETA, DesiredDeparture, UnloadContainers, LoadContainers, _, _, AssignedDockId), Day, Allocations, MultiCrane, SlotAlloc, Delay) :-
    TotalContainers is UnloadContainers + LoadContainers,

    % Search for start time from ETA upwards
    MaxStart is ETA + 48,
    between(ETA, MaxStart, Start),

    % Choose cranes based on multi-crane mode (_RequiredQuals would be needed here for staff matching)
    choose_cranes_for_slot(Start, Day, Allocations, TotalContainers, MultiCrane, CraneIds, Duration, StaffId, _RequiredQuals),

    End is Start + Duration,

    % Check resources
    check_dock_available(AssignedDockId, Start, End, Allocations),
    check_multiple_cranes_available_from_ids(CraneIds, Start, End, Allocations),

    % Find storage
    find_storage_for_slot(Start, End, Allocations, StorageId),

    % Calculate delay
    calculate_delay(End, DesiredDeparture, Delay),

    % Create allocation entries for all cranes
    create_crane_allocations(CraneIds, Start, End, CraneAllocs),
    append([
        alloc(VesselId, AssignedDockId, CraneIds, StaffId, StorageId, Start, End),
        alloc(dock, AssignedDockId, Start, End),
        alloc(staff, StaffId, Start, End),
        alloc(storage, StorageId, Start, End)
    ], CraneAllocs, SlotAlloc),
    ! .

% Helper: find storage for slot
find_storage_for_slot(Start, End, Allocations, StorageId) :-
    available_storage(StorageId, _),
    check_storage_available(StorageId, Start, End, Allocations),
    !.
find_storage_for_slot(_, _, _, 'STORAGE-DEFAULT').

% Helper: calculate delay
calculate_delay(End, DesiredDeparture, Delay) :-
    End > DesiredDeparture,
    !,
    Delay is End - DesiredDeparture.
calculate_delay(_, _, 0).

% Helper: choose cranes for slot - single crane mode
choose_cranes_for_slot(Start, Day, Allocations, TotalContainers, false, [CraneId], Duration, StaffId, CraneRequiredQuals) :-
    available_crane(CraneId, _, CraneRequiredQuals, Capacity),
    calculate_operation_duration(TotalContainers, Capacity, false, Duration),
    End is Start + Duration,
    check_crane_available(CraneId, Start, End, Allocations),
    available_staff(StaffId, _, StaffQuals, StaffWindows),
    staff_has_qualifications(StaffQuals, CraneRequiredQuals),
    staff_within_availability_window(Start, End, Day, StaffWindows),
    check_staff_available(StaffId, Start, End, Allocations).

% Helper: choose cranes for slot - multi-crane mode
choose_cranes_for_slot(Start, Day, Allocations, TotalContainers, true, CraneIds, Duration, StaffId, RequiredQuals) :-
    available_crane(_, _, RequiredQuals, _),
    End is Start + 24, % Temporary end for finding cranes
    find_multiple_available_cranes(Start, End, RequiredQuals, Allocations, 4, CraneList, TotalCapacity),
    length(CraneList, NumCranes),
    NumCranes >= 2,
    extract_crane_ids(CraneList, CraneIds),
    RawDuration is TotalContainers / TotalCapacity,
    Duration is max(0.25, RawDuration),
    ActualEnd is Start + Duration,
    available_staff(StaffId, _, StaffQuals, StaffWindows),
    staff_has_qualifications(StaffQuals, RequiredQuals),
    staff_within_availability_window(Start, ActualEnd, Day, StaffWindows),
    check_staff_available(StaffId, Start, ActualEnd, Allocations).

% Helper: fallback to single crane if multi-crane not available
choose_cranes_for_slot(Start, Day, Allocations, TotalContainers, true, CraneIds, Duration, StaffId, RequiredQuals) :-
    choose_cranes_for_slot(Start, Day, Allocations, TotalContainers, false, CraneIds, Duration, StaffId, RequiredQuals).

% Helper: check availability for list of crane IDs
check_multiple_cranes_available_from_ids([], _, _, _).
check_multiple_cranes_available_from_ids([CraneId|Rest], Start, End, Allocations) :-
    check_crane_available(CraneId, Start, End, Allocations),
    check_multiple_cranes_available_from_ids(Rest, Start, End, Allocations).

% Helper: create allocation entries for multiple cranes
create_crane_allocations([], _, _, []).
create_crane_allocations([CraneId|Rest], Start, End, [alloc(crane, CraneId, Start, End)|RestAllocs]) :-
    create_crane_allocations(Rest, Start, End, RestAllocs).