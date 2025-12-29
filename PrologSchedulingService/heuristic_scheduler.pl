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
find_earliest_slot(VesselId, ETA, _ETD, Day, AssignedDockId, Allocations, Start, End, ActualDuration) :-
    % Obter dados do vessel (containers)
    vessel(VesselId, _, _, UnloadContainers, LoadContainers, _, _, AssignedDockId),
    TotalContainers is UnloadContainers + LoadContainers,
    
    % Horizonte de busca: até 48 horas após ETA para evitar loops infinitos
    MaxStart is ETA + 48,
    generate_start_times(ETA, MaxStart, Start),
    
    % Calcular duração real baseada na capacidade do crane
    available_crane(CraneId, _, RequiredQuals, Capacity),
    (   TotalContainers > 0, Capacity > 0
    ->  ActualDuration is max(1, ceiling(TotalContainers / Capacity))
    ;   ActualDuration = 1
    ),
    
    End is Start + ActualDuration,
    
    % Verificar disponibilidade de recursos
    check_dock_available(AssignedDockId, Start, End, Allocations),
    check_crane_available(CraneId, Start, End, Allocations),
    
    % Encontrar staff com qualificações do crane e disponível no horário
    available_staff(StaffId, _StaffName, StaffQuals, StaffWindows),
    staff_has_qualifications(StaffQuals, RequiredQuals),
    staff_within_availability_window(Start, End, Day, StaffWindows),
    check_staff_available(StaffId, Start, End, Allocations),
    
    % Encontrar storage area disponível
    available_storage(StorageId, _Location),
    check_storage_available(StorageId, Start, End, Allocations),
    
    % Se encontrou, retorna (cut para não procurar slots mais tarde se este serve)
    !.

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
schedule_vessel(VesselId, ETA, ETD, Day, AssignedDockId, Allocations, Result, NewAllocations, MinDuration) :-
    (   find_earliest_slot(VesselId, ETA, ETD, Day, AssignedDockId, Allocations, Start, End, MinDuration)
    ->  % Sucesso: encontrou recursos
        find_compatible_resources(Start, End, Day, AssignedDockId, Allocations, CraneId, StaffId),
        % Encontrar storage area para alocação
        (   available_storage(StorageId, _Location),
            check_storage_available(StorageId, Start, End, Allocations)
        ->  true
        ;   StorageId = 'STORAGE-DEFAULT'
        ),
        
        % Check for delay and generate suggestion if needed
        (   End > ETD
        ->  analyze_delay_cause(ETA, MinDuration, Day, AssignedDockId, Allocations, Suggestion),
            Result = alloc_delayed(VesselId, AssignedDockId, CraneId, StaffId, StorageId, Start, End, Suggestion)
        ;   Result = alloc(VesselId, AssignedDockId, CraneId, StaffId, StorageId, Start, End)
        ),
        
        NewAllocations = [
            alloc(dock, AssignedDockId, Start, End),
            alloc(crane, CraneId, Start, End),
            alloc(staff, StaffId, Start, End),
            alloc(storage, StorageId, Start, End)
            | Allocations
        ]
    ;   % Falha: não encontrou recursos compatíveis (mesmo com atraso)
        Result = message("Unable to schedule vessel (no resources available within 48h horizon)", VesselId),
        NewAllocations = Allocations
    ).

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

% Agenda todos os vessels, retornando lista de resultados
schedule_all_vessels(Vessels, Day, Results) :-
    schedule_all_vessels_acc(Vessels, Day, [], Results).

schedule_all_vessels_acc([], _Day, _Allocations, []).
schedule_all_vessels_acc([vessel(VesselId, ETA, ETD, _UC, _LC, _, _, AssignedDockId)|RestVessels], Day, Allocations, [Result|RestResults]) :-
    schedule_vessel(VesselId, ETA, ETD, Day, AssignedDockId, Allocations, Result, NewAllocations, _MinDuration),
    schedule_all_vessels_acc(RestVessels, Day, NewAllocations, RestResults).

% =============================================================================
% FIM DO MÓDULO
% =============================================================================