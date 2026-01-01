% =============================================================================
% Common Scheduler Predicates
% =============================================================================
% Shared helper predicates for checking resource availability and constraints.
% Used by both heuristic_scheduler.pl and scheduler_legacy.pl.
% =============================================================================

:- use_module(library(lists)).

% Verifica se dois intervalos de tempo se sobrepõem
time_overlap(Start1, End1, Start2, End2) :-
    Start1 < End2,
    Start2 < End1.

% Verifica se uma dock está disponível no intervalo [Start, End]
% Allocations é a lista de alocações já feitas: alloc(dock/crane/staff, Id, S, E)
check_dock_available(DockId, Start, End, Allocations) :-
    \+ (
        member(alloc(dock, DockId, AllocStart, AllocEnd), Allocations),
        time_overlap(Start, End, AllocStart, AllocEnd)
    ).

% Verifica se um crane está disponível no intervalo [Start, End]
check_crane_available(CraneId, Start, End, Allocations) :-
    \+ (
        member(alloc(crane, CraneId, AllocStart, AllocEnd), Allocations),
        time_overlap(Start, End, AllocStart, AllocEnd)
    ).

% Verifica se um staff member está disponível no intervalo [Start, End]
check_staff_available(StaffId, Start, End, Allocations) :-
    \+ (
        member(alloc(staff, StaffId, AllocStart, AllocEnd), Allocations),
        time_overlap(Start, End, AllocStart, AllocEnd)
    ).

% Verifica se uma storage area está disponível no intervalo [Start, End]
check_storage_available(StorageId, Start, End, Allocations) :-
    \+ (
        member(alloc(storage, StorageId, AllocStart, AllocEnd), Allocations),
        time_overlap(Start, End, AllocStart, AllocEnd)
    ).

% Verifica se staff tem TODAS as qualificações necessárias
staff_has_qualifications(StaffQuals, RequiredQuals) :-
    forall(member(Req, RequiredQuals), member(Req, StaffQuals)).

% Verifica se o intervalo [Start, End] está dentro da janela de disponibilidade do staff
% StaffWindows é uma lista de janelas: window(Day, StartHour, EndHour)
staff_within_availability_window(Start, End, Day, StaffWindows) :-
    member(window(Day, WinStart, WinEnd), StaffWindows),
    % Normalizar Start e End para horas do dia (modulo 24)
    StartMod is Start - 24 * floor(Start / 24),
    EndMod is End - 24 * floor(End / 24),
    % Pequena tolerância de 5 minutos (0.0833 horas) para lidar com arredondamentos
    Tolerance = 0.1,
    % Verificar se o intervalo está contido na janela (com tolerância)
    StartMod >= WinStart - Tolerance,
    EndMod =< WinEnd + Tolerance.
    
% Pattern 1: Single crane mode (MultiCrane = false)
calculate_operation_duration(TotalContainers, SingleCraneCapacity, false, Duration) :-
    TotalContainers > 0,
    SingleCraneCapacity > 0,
    Duration is max(1, ceiling(TotalContainers / SingleCraneCapacity)).
    
% Pattern 2: Multi-crane mode with 2+ cranes available
calculate_operation_duration(TotalContainers, SingleCraneCapacity, true, Duration) :-
    TotalContainers > 0,
    SingleCraneCapacity > 0,
    findall(C, available_crane(C, _, _, _), AllCranes),
    length(AllCranes, NumCranes),
    NumCranes >= 2,  % Changed from 3 to 2
    EffectiveCranes is min(NumCranes, 4),  % Max 4 cranes
    TotalCapacity is SingleCraneCapacity * EffectiveCranes,
    % Use fractional hours for more accurate duration
    Duration is max(0.25, TotalContainers / TotalCapacity).

% Pattern 3: Multi-crane mode but not enough cranes - fallback to single
calculate_operation_duration(TotalContainers, SingleCraneCapacity, true, Duration) :-
    TotalContainers > 0,
    SingleCraneCapacity > 0,
    findall(C, available_crane(C, _, _, _), AllCranes),
    length(AllCranes, NumCranes),
    NumCranes < 2,  % Changed from 3 to 2
    Duration is max(1, ceiling(TotalContainers / SingleCraneCapacity)).

% Pattern 4: Fallback for zero containers
calculate_operation_duration(_, _, _, 1).

% Find multiple available cranes for a vessel operation
% Returns a list of crane IDs and their combined capacity
find_multiple_available_cranes(Start, End, RequiredQuals, Allocations, MaxCranes, CraneList, TotalCapacity) :-
    findall(
        crane(CId, Cap),
        (
            available_crane(CId, _, CraneQuals, Cap),
            staff_has_qualifications(RequiredQuals, CraneQuals),
            check_crane_available(CId, Start, End, Allocations)
        ),
        AvailableCranes
    ),
    length(AvailableCranes, NumAvailable),
    NumToUse is min(NumAvailable, MaxCranes),
    take_first_n_cranes(AvailableCranes, NumToUse, CraneList),
    sum_crane_capacities(CraneList, TotalCapacity).

% Helper:  take first N cranes from list
take_first_n_cranes(_, 0, []).
take_first_n_cranes([crane(Id, Cap)|Rest], N, [crane(Id, Cap)|Result]) :-
    N > 0,
    N1 is N - 1,
    take_first_n_cranes(Rest, N1, Result).
take_first_n_cranes([], _, []).

% Helper: sum capacities of cranes
sum_crane_capacities([], 0).
sum_crane_capacities([crane(_, Cap)|Rest], Total) :-
    sum_crane_capacities(Rest, RestTotal),
    Total is Cap + RestTotal.

% Check if all cranes in a list are available
check_multiple_cranes_available([], _, _, _).
check_multiple_cranes_available([crane(CraneId, _)|Rest], Start, End, Allocations) :-
    check_crane_available(CraneId, Start, End, Allocations),
    check_multiple_cranes_available(Rest, Start, End, Allocations).

% Extract crane IDs from crane list
extract_crane_ids([], []).
extract_crane_ids([crane(Id, _)|Rest], [Id|RestIds]) :-
    extract_crane_ids(Rest, RestIds).