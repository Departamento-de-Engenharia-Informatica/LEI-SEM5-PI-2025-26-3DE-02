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
% 1. PREDICADOS AUXILIARES DE VERIFICAÇÃO
% =============================================================================
% (Movidos para scheduler_common.pl)

% =============================================================================
% 2. BUSCA DA MENOR JANELA POSSÍVEL
% =============================================================================

% Tenta encontrar a menor janela (Start, End) dentro de [ETA, ETD] que satisfaça todas as restrições
% Calcula duração baseada nos containers do vessel e capacidade do crane
% AssignedDockId é a doca já atribuída ao vessel (não precisa procurar)
find_minimal_window(VesselId, ETA, ETD, Day, AssignedDockId, Allocations, Start, End, ActualDuration) :-
    % Obter dados do vessel (containers)
    vessel(VesselId, _, _, UnloadContainers, LoadContainers, _, _, AssignedDockId),
    TotalContainers is UnloadContainers + LoadContainers,
    
    % ESTRATÉGIA PARA PARALELISMO:
    % Tentar primeiro o ETA (horário mais cedo) com diferentes cranes/staff
    % Isso força vessels simultâneos a usar recursos diferentes
    MaxStart is ETD - 1,  % Assume 1 hora mínima para calcular range
    (   MaxStart >= ETA
    ->  between(ETA, MaxStart, Start)
    ;   Start = ETA
    ),
    
    % Calcular duração real baseada na capacidade do crane
    available_crane(CraneId, _, RequiredQuals, Capacity),
    (   TotalContainers > 0, Capacity > 0
    ->  ActualDuration is max(1, ceiling(TotalContainers / Capacity))
    ;   ActualDuration = 1  % Mínimo de 1 hora se não há containers
    ),
    
    End is Start + ActualDuration,
    End =< ETD,
    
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
    
    % Se encontrou, retorna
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

% =============================================================================
% 3. SCHEDULER PRINCIPAL
% =============================================================================

% Agenda um único vessel, retornando alocação ou mensagem de erro
% AssignedDockId vem do vessel/8 (doca pré-atribuída)
schedule_vessel(VesselId, ETA, ETD, Day, AssignedDockId, Allocations, Result, NewAllocations, MinDuration) :-
    (   find_minimal_window(VesselId, ETA, ETD, Day, AssignedDockId, Allocations, Start, End, MinDuration)
    ->  % Sucesso: encontrou recursos
        find_compatible_resources(Start, End, Day, AssignedDockId, Allocations, CraneId, StaffId),
        % Encontrar storage area para alocação
        (   available_storage(StorageId, _Location),
            check_storage_available(StorageId, Start, End, Allocations)
        ->  true
        ;   StorageId = 'STORAGE-DEFAULT'
        ),
        Result = alloc(VesselId, AssignedDockId, CraneId, StaffId, StorageId, Start, End),
        NewAllocations = [
            alloc(dock, AssignedDockId, Start, End),
            alloc(crane, CraneId, Start, End),
            alloc(staff, StaffId, Start, End),
            alloc(storage, StorageId, Start, End)
            | Allocations
        ]
    ;   % Falha: não encontrou recursos compatíveis
        (   \+ check_dock_available(AssignedDockId, ETA, ETD, Allocations)
        ->  Result = message("Assigned dock not available in vessel time window", VesselId)
        ;   \+ (available_crane(_, _, RequiredQuals, _), 
                available_staff(_, _, StaffQuals, _), 
                staff_has_qualifications(StaffQuals, RequiredQuals))
        ->  Result = message("No staff with required crane qualifications for vessel", VesselId)
        ;   \+ (available_staff(_StId, _, StaffQuals, StaffWindows),
                available_crane(_, _, RequiredQuals, _),
                staff_has_qualifications(StaffQuals, RequiredQuals),
                member(window(Day, _, _), StaffWindows))
        ->  Result = message("No qualified staff available during vessel time window for vessel", VesselId)
        ;   Result = message("Unable to schedule vessel within ETA-ETD window", VesselId)
        ),
        NewAllocations = Allocations
    ).

% =============================================================================
% 4. SCHEDULER GLOBAL
% =============================================================================

% Agenda todos os vessels, retornando lista de resultados
% Vessels é lista de vessel(Id, ETA, ETD, UnloadContainers, LoadContainers, _, _)
schedule_all_vessels(Vessels, Day, Results) :-
    schedule_all_vessels_acc(Vessels, Day, [], Results).

schedule_all_vessels_acc([], _Day, _Allocations, []).
schedule_all_vessels_acc([vessel(VesselId, ETA, ETD, _UC, _LC, _, _,
AssignedDockId)|RestVessels], Day, Allocations, [Result|RestResults]) :-
    schedule_vessel(VesselId, ETA, ETD, Day, AssignedDockId, Allocations, Result, NewAllocations, _MinDuration),
    schedule_all_vessels_acc(RestVessels, Day, NewAllocations, RestResults).

% =============================================================================
% FIM DO MÓDULO
% =============================================================================
