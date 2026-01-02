% =============================================================================
% Heuristic Vessel Scheduling Algorithm
% =============================================================================
% Este módulo implementa um algoritmo de scheduling que:
% 1. NÃO usa durações pré-definidas
% 2. Encontra a MENOR janela possível (Start, End) dentro de [ETA, ETD]
% 3. Verifica disponibilidade de dock, crane E staff simultaneamente
% 4. Retorna alloc(...) ou message(...) explicando a impossibilidade
% =============================================================================
% NOTA: Este arquivo é carregado diretamente em server.pl (não é um módulo separado)
% para ter acesso aos predicados dinâmicos available_dock, available_crane, available_staff
% =============================================================================

:- use_module(library(lists)).

% =============================================================================
% 1. BUSCA DO PRIMEIRO SLOT DISPONÍVEL
% =============================================================================

% Encontra o primeiro slot válido a partir do ETA, permitindo atrasos. 
% Version with multi-crane support
% Line 20-40: Update find_earliest_slot signature
find_earliest_slot(VesselId, ETA, _ETD, Day, AssignedDockId, Allocations, MultiCrane, Start, End, ActualDuration, CraneIds, StaffId) :-
    vessel(VesselId, _, _, UnloadContainers, LoadContainers, _, _, AssignedDockId),
    TotalContainers is UnloadContainers + LoadContainers,
    
    MaxStart is ETA + 48,
    generate_start_times(ETA, MaxStart, Start),
    
    % This now returns StaffId
    choose_cranes_for_operation(Start, Day, Allocations, TotalContainers, MultiCrane, CraneIds, ActualDuration, StaffId),
    
    End is Start + ActualDuration,
    
    check_dock_available(AssignedDockId, Start, End, Allocations),
    
    available_storage(StorageId, _Location),
    check_storage_available(StorageId, Start, End, Allocations),
    !.

% Helper: Choose cranes based on multi-crane mode
% Single crane mode
choose_cranes_for_operation(Start, Day, Allocations, TotalContainers, false, [CraneId], ActualDuration, StaffId) :-
    available_crane(CraneId, _, RequiredQuals, Capacity),
    % Calculate End locally for checking
    calculate_operation_duration(TotalContainers, Capacity, false, ActualDuration),
    End is Start + ActualDuration,
    check_crane_available(CraneId, Start, End, Allocations),
    
    available_staff(StaffId, _StaffName, StaffQuals, StaffWindows),
    staff_has_qualifications(StaffQuals, RequiredQuals),
    staff_within_availability_window(Start, End, Day, StaffWindows),
    check_staff_available(StaffId, Start, End, Allocations).

% Multi-crane mode: try to use multiple cranes (2 or more)
choose_cranes_for_operation(Start, Day, Allocations, TotalContainers, true, CraneIds, ActualDuration, StaffId) :-
    available_crane(_FirstCrane, _, RequiredQuals, _),
    % Use temporary End for finding cranes
    TempEnd is Start + 24,
    find_multiple_available_cranes(Start, TempEnd, RequiredQuals, Allocations, 4, CraneList, TotalCapacity),
    length(CraneList, NumCranes),
    NumCranes >= 2,
    
    % Use fractional hours for more accurate duration
    RawDuration is TotalContainers / TotalCapacity,
    ActualDuration is max(0.25, RawDuration),
    End is Start + ActualDuration,
    
    extract_crane_ids(CraneList, CraneIds),
    
    available_staff(StaffId, _StaffName, StaffQuals, StaffWindows),
    staff_has_qualifications(StaffQuals, RequiredQuals),
    staff_within_availability_window(Start, End, Day, StaffWindows),
    check_staff_available(StaffId, Start, End, Allocations).

% Multi-crane fallback: use single crane if not enough available
choose_cranes_for_operation(Start, Day, Allocations, TotalContainers, true, [CraneId], ActualDuration, StaffId) :-
    choose_cranes_for_operation(Start, Day, Allocations, TotalContainers, false, [CraneId], ActualDuration, StaffId).

% Encontra crane e staff compatíveis para o intervalo (doca já definida)
find_compatible_resources(Start, End, Day, _AssignedDockId, Allocations, CraneId, StaffId) :-
    % 1. Encontrar crane com qualificações
    available_crane(CraneId, _, RequiredQuals, _Capacity),
    check_crane_available(CraneId, Start, End, Allocations),
    
    % 2. Encontrar staff com as qualificações do crane E disponível no horário
    available_staff(StaffId, _, StaffQuals, StaffWindows),
    staff_has_qualifications(StaffQuals, RequiredQuals),
    staff_within_availability_window(Start, End, Day, StaffWindows),
    check_staff_available(StaffId, Start, End, Allocations).

% Gerador de tempos com granularidade de 1 minuto
generate_start_times(Start, Max, Current) :-
    Start =< Max,
    Current = Start.
generate_start_times(Start, Max, Current) :-
    Step is 1/60, % 1 minute
    Next is Start + Step,
    Next =< Max,
    generate_start_times(Next, Max, Current).

% =============================================================================
% 2. SCHEDULER PRINCIPAL
% =============================================================================

% Agenda um único vessel, retornando alocação ou mensagem de erro
% Line 105-146: Update schedule_vessel
% Success case - found slot
schedule_vessel(VesselId, ETA, ETD, Day, AssignedDockId, Allocations, MultiCrane, Result, NewAllocations, MinDuration, CraneIds) :-
    find_earliest_slot(VesselId, ETA, ETD, Day, AssignedDockId, Allocations, MultiCrane, Start, End, MinDuration, CraneIds, StaffId),
    % CraneIds is now a list, need to format it properly
    format_crane_output_for_result(CraneIds, CraneOutput),
    
    % Find storage (staff is already found above)
    find_storage_for_vessel(Start, End, Allocations, StorageId),
    
    % Check for delay and create result
    create_vessel_result(VesselId, ETA, ETD, MinDuration, Day, AssignedDockId, Allocations, CraneOutput, StaffId, StorageId, Start, End, Result),
    
    % Create allocations for all cranes
    create_crane_allocations_heuristic(CraneIds, Start, End, CraneAllocs),
    append([
        alloc(dock, AssignedDockId, Start, End),
        alloc(staff, StaffId, Start, End),
        alloc(storage, StorageId, Start, End)
    ], CraneAllocs, NewAllocations),
    !.

% Failure case - no slot found
schedule_vessel(VesselId, _ETA, _ETD, _Day, _AssignedDockId, Allocations, _MultiCrane, Result, Allocations, 0, []) :-
    Result = message("Unable to schedule vessel (no resources available within 48h horizon)", VesselId).

% Helper: format crane output
format_crane_output_for_result([SingleCrane], SingleCrane) :- !.
format_crane_output_for_result(CraneIds, CraneIds).

% Helper: find storage
find_storage_for_vessel(Start, End, Allocations, StorageId) :-
    available_storage(StorageId, _Location),
    check_storage_available(StorageId, Start, End, Allocations),
    !.
find_storage_for_vessel(_, _, _, 'STORAGE-DEFAULT').

% Helper: create result based on delay
create_vessel_result(VesselId, _ETA, ETD, MinDuration, Day, AssignedDockId, Allocations, CraneOutput, StaffId, StorageId, Start, End, Result) :-
    End > ETD,
    !,
    analyze_delay_cause(ETD, MinDuration, Day, AssignedDockId, Allocations, Suggestion),
    Result = alloc_delayed(VesselId, AssignedDockId, CraneOutput, StaffId, StorageId, Start, End, Suggestion).

create_vessel_result(VesselId, _ETA, _ETD, _MinDuration, _Day, AssignedDockId, _Allocations, CraneOutput, StaffId, StorageId, Start, End, Result) :-
    Result = alloc(VesselId, AssignedDockId, CraneOutput, StaffId, StorageId, Start, End).

create_crane_allocations_heuristic([], _, _, []).
create_crane_allocations_heuristic([CraneId|Rest], Start, End, [alloc(crane, CraneId, Start, End)|RestAllocs]) :-
    create_crane_allocations_heuristic(Rest, Start, End, RestAllocs).

% Analisa a causa do atraso verificando a disponibilidade de recursos no ETA
analyze_delay_cause(ETA, Duration, Day, AssignedDockId, Allocations, Suggestion) :-
    End is ETA + Duration,
    check_dock_available(AssignedDockId, ETA, End, Allocations),
    !,
    analyze_crane_staff_issue(ETA, End, Day, Allocations, Suggestion).
    
analyze_delay_cause(_ETA, _Duration, _Day, _AssignedDockId, _Allocations, "Assigned dock was occupied. Consider adding more docks or reassigning.").

% Helper: analyze crane/staff issues
analyze_crane_staff_issue(ETA, End, Day, Allocations, Suggestion) :-
    findall(C, (available_crane(C,_,_,_), check_crane_available(C, ETA, End, Allocations)), FreeCranes),
    FreeCranes \= [],
    !,
    analyze_staff_issue(ETA, End, Day, Allocations, FreeCranes, Suggestion).

analyze_crane_staff_issue(_ETA, _End, _Day, _Allocations, "All cranes were occupied. Consider adding more cranes.").

% Helper: analyze staff issues
analyze_staff_issue(ETA, End, Day, Allocations, FreeCranes, Suggestion) :-
    findall(S, (
        member(C, FreeCranes),
        available_crane(C, _, ReqQuals, _),
        available_staff(S, _, StaffQuals, StaffWindows),
        staff_has_qualifications(StaffQuals, ReqQuals),
        staff_within_availability_window(ETA, End, Day, StaffWindows),
        check_staff_available(S, ETA, End, Allocations)
    ), FreeStaff),
    FreeStaff = [],
    !,
    check_occupied_staff(ETA, End, Day, FreeCranes, Allocations, Suggestion).

analyze_staff_issue(_ETA, _End, _Day, _Allocations, _FreeCranes, "Delay due to unknown constraint.").

% Helper: check if staff is occupied vs unavailable
check_occupied_staff(ETA, End, Day, FreeCranes, Allocations, "All qualified staff were occupied. Consider adding more staff.") :-
    findall(S2, (
        member(C, FreeCranes), 
        available_crane(C, _, ReqQuals, _),
        available_staff(S2, _, StaffQuals, StaffWindows),
        staff_has_qualifications(StaffQuals, ReqQuals),
        staff_within_availability_window(ETA, End, Day, StaffWindows),
        \+ check_staff_available(S2, ETA, End, Allocations)
    ), OccupiedStaff),
    OccupiedStaff \= [],
    !.

check_occupied_staff(_ETA, _End, _Day, _FreeCranes, _Allocations, "No staff available during this time window. Consider extending staff shifts.").

% =============================================================================
% 3. SCHEDULER GLOBAL
% =============================================================================

% Add MultiCrane parameter
schedule_all_vessels(Vessels, Day, MultiCrane, Results) :-
    schedule_all_vessels_acc(Vessels, Day, MultiCrane, [], Results).

schedule_all_vessels_acc([], _Day, _MultiCrane, _Allocations, []).
schedule_all_vessels_acc([vessel(VesselId, ETA, ETD, _UC, _LC, _, _, AssignedDockId)|RestVessels], Day, MultiCrane, Allocations, [Result|RestResults]) :-
    schedule_vessel(VesselId, ETA, ETD, Day, AssignedDockId, Allocations, MultiCrane, Result, NewAllocations, _MinDuration, _CraneIds),
    schedule_all_vessels_acc(RestVessels, Day, MultiCrane, NewAllocations, RestResults).

% =============================================================================
% FIM DO MÓDULO
% =============================================================================