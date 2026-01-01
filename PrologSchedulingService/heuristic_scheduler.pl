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
    NumCranes >= 2,  % Changed from 3 to 2
    
    % Use fractional hours for more accurate duration
    ActualDuration is max(0.25, TotalContainers / TotalCapacity),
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
schedule_vessel(VesselId, ETA, ETD, Day, AssignedDockId, Allocations, MultiCrane, Result, NewAllocations, MinDuration, CraneIds) :-
    (   find_earliest_slot(VesselId, ETA, ETD, Day, AssignedDockId, Allocations, MultiCrane, Start, End, MinDuration, CraneIds, StaffId)
    ->  % Success - StaffId is now available! 
        % CraneIds is now a list, need to format it properly
        (   CraneIds = [SingleCrane]
        ->  CraneOutput = SingleCrane
        ;   CraneOutput = CraneIds
        ),
        
        % Find storage (staff is already found above)
        (   available_storage(StorageId, _Location),
            check_storage_available(StorageId, Start, End, Allocations)
        ->  true
        ;   StorageId = 'STORAGE-DEFAULT'
        ),
        
        % Check for delay
        (   End > ETD
        ->  analyze_delay_cause(ETA, MinDuration, Day, AssignedDockId, Allocations, Suggestion),
            Result = alloc_delayed(VesselId, AssignedDockId, CraneOutput, StaffId, StorageId, Start, End, Suggestion)
        ;   Result = alloc(VesselId, AssignedDockId, CraneOutput, StaffId, StorageId, Start, End)
        ),
        
        % Create allocations for all cranes
        create_crane_allocations_heuristic(CraneIds, Start, End, CraneAllocs),
        append([
            alloc(dock, AssignedDockId, Start, End),
            alloc(staff, StaffId, Start, End),
            alloc(storage, StorageId, Start, End)
        ], CraneAllocs, NewAllocations)
    ;   % Failure
        Result = message("Unable to schedule vessel (no resources available within 48h horizon)", VesselId),
        NewAllocations = Allocations
    ).

create_crane_allocations_heuristic([], _, _, []).
create_crane_allocations_heuristic([CraneId|Rest], Start, End, [alloc(crane, CraneId, Start, End)|RestAllocs]) :-
    create_crane_allocations_heuristic(Rest, Start, End, RestAllocs).

% Analisa a causa do atraso verificando a disponibilidade de recursos no ETA
analyze_delay_cause(ETA, Duration, Day, AssignedDockId, Allocations, Suggestion) :-
    End is ETA + Duration,
    
    (   \+ check_dock_available(AssignedDockId, ETA, End, Allocations)
    ->  Suggestion = "Assigned dock was occupied. Consider adding more docks or reassigning."
    ;   findall(C, (available_crane(C,_,_,_), check_crane_available(C, ETA, End, Allocations)), FreeCranes),
        (   FreeCranes == []
        ->  Suggestion = "All cranes were occupied. Consider adding more cranes."
        ;   % We have free cranes, so it must be staff
            findall(S, (
                member(C, FreeCranes),
                available_crane(C, _, ReqQuals, _),
                available_staff(S, _, StaffQuals, StaffWindows),
                staff_has_qualifications(StaffQuals, ReqQuals),
                staff_within_availability_window(ETA, End, Day, StaffWindows),
                check_staff_available(S, ETA, End, Allocations)
            ), FreeStaff),
            (   FreeStaff == []
            ->  % Why no staff?
                % Check if any staff is occupied
                findall(S2, (
                    member(C, FreeCranes), available_crane(C, _, ReqQuals, _),
                    available_staff(S2, _, StaffQuals, StaffWindows),
                    staff_has_qualifications(StaffQuals, ReqQuals),
                    staff_within_availability_window(ETA, End, Day, StaffWindows),
                    \+ check_staff_available(S2, ETA, End, Allocations)
                ), OccupiedStaff),
                (   OccupiedStaff \= []
                ->  Suggestion = "All qualified staff were occupied. Consider adding more staff."
                ;   Suggestion = "No staff available during this time window. Consider extending staff shifts."
                )
            ;   Suggestion = "Delay due to unknown constraint."
            )
        )
    ).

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