% =============================================================================
% Optimal Vessel Scheduling Algorithm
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

% Verifica se dois intervalos de tempo se sobrepõem
time_overlap(Start1, End1, Start2, End2) :-
    Start1 < End2,
    Start2 < End1.

% Verifica se uma dock está disponível no intervalo [Start, End]
% Allocations é a lista de alocações já feitas: alloc(dock/crane/staff, Id, S, E)
check_dock_available(DockId, Start, End, Allocations) :-
    format(user_error, '[DEBUG] Checking dock ~w availability [~w-~w], Allocations=~w~n', [DockId, Start, End, Allocations]),
    \+ (
        member(alloc(dock, DockId, AllocStart, AllocEnd), Allocations),
        time_overlap(Start, End, AllocStart, AllocEnd)
    ).

% Verifica se um crane está disponível no intervalo [Start, End]
check_crane_available(CraneId, Start, End, Allocations) :-
    format(user_error, '[DEBUG] Checking crane ~w availability [~w-~w], Allocations=~w~n', [CraneId, Start, End, Allocations]),
    \+ (
        member(alloc(crane, CraneId, AllocStart, AllocEnd), Allocations),
        time_overlap(Start, End, AllocStart, AllocEnd)
    ).

% Verifica se um staff member está disponível no intervalo [Start, End]
check_staff_available(StaffId, Start, End, Allocations) :-
    format(user_error, '[DEBUG] Checking staff ~w availability [~w-~w], Allocations=~w~n', [StaffId, Start, End, Allocations]),
    \+ (
        member(alloc(staff, StaffId, AllocStart, AllocEnd), Allocations),
        time_overlap(Start, End, AllocStart, AllocEnd)
    ).

% Verifica se uma storage area está disponível no intervalo [Start, End]
check_storage_available(StorageId, Start, End, Allocations) :-
    format(user_error, '[DEBUG] Checking storage ~w availability [~w-~w], Allocations=~w~n', [StorageId, Start, End, Allocations]),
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
    StartMod is Start mod 24,
    EndMod is End mod 24,
    % Pequena tolerância de 5 minutos (0.0833 horas) para lidar com arredondamentos
    Tolerance = 0.1,
    % Verificar se o intervalo está contido na janela (com tolerância)
    StartMod >= WinStart - Tolerance,
    EndMod =< WinEnd + Tolerance.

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
    
    format(user_error, '[DEBUG] Vessel ~w: ~w containers, trying crane ~w (capacity ~w/h) for window [~w-~w] (~w hours)~n',
           [VesselId, TotalContainers, CraneId, Capacity, Start, End, ActualDuration]),
    
    % Verificar disponibilidade de recursos
    check_dock_available(AssignedDockId, Start, End, Allocations),
    check_crane_available(CraneId, Start, End, Allocations),
    
    format(user_error, '[DEBUG] Looking for staff with qualifications ~w for window [~w-~w] on day ~w~n',
           [RequiredQuals, Start, End, Day]),
    
    % Encontrar staff com qualificações do crane e disponível no horário
    available_staff(StaffId, StaffName, StaffQuals, StaffWindows),
    format(user_error, '[DEBUG] Checking staff ~w (~w) with quals ~w~n', [StaffId, StaffName, StaffQuals]),
    
    staff_has_qualifications(StaffQuals, RequiredQuals),
    format(user_error, '[DEBUG] Staff ~w HAS required qualifications!~n', [StaffId]),
    
    format(user_error, '[DEBUG] Checking if staff ~w is within availability window for day ~w, windows: ~w~n',
           [StaffId, Day, StaffWindows]),
    staff_within_availability_window(Start, End, Day, StaffWindows),
    format(user_error, '[DEBUG] Staff ~w IS within availability window!~n', [StaffId]),
    
    check_staff_available(StaffId, Start, End, Allocations),
    format(user_error, '[DEBUG] Staff ~w is available (not conflicting)!~n', [StaffId]),
    
    % Encontrar storage area disponível
    format(user_error, '[DEBUG] Looking for available storage area...~n', []),
    available_storage(StorageId, Location),
    format(user_error, '[DEBUG] Checking storage ~w (~w)~n', [StorageId, Location]),
    check_storage_available(StorageId, Start, End, Allocations),
    format(user_error, '[DEBUG] Storage ~w is available!~n', [StorageId]),
    
    format(user_error, '[DEBUG] ✓ SUCCESS! Found allocation: Dock=~w, Crane=~w, Staff=~w, Storage=~w, Window=[~w-~w] (~w hours)~n',
           [AssignedDockId, CraneId, StaffId, StorageId, Start, End, ActualDuration]),
    
    % Se encontrou, retorna
    !.

% Encontra crane e staff compatíveis para o intervalo (doca já definida)
find_compatible_resources(Start, End, Day, _AssignedDockId, Allocations, CraneId, StaffId) :-
    % 1. Encontrar crane com qualificações
    format(user_error, '[DEBUG] Searching for available crane...~n', []),
    available_crane(CraneId, _, RequiredQuals, _Capacity),
    format(user_error, '[DEBUG] Found crane ~w requiring quals: ~w~n', [CraneId, RequiredQuals]),
    check_crane_available(CraneId, Start, End, Allocations),
    format(user_error, '[DEBUG] Crane ~w is available~n', [CraneId]),
    
    % 2. Encontrar staff com as qualificações do crane E disponível no horário
    format(user_error, '[DEBUG] Searching for staff with quals ~w...~n', [RequiredQuals]),
    available_staff(StaffId, _, StaffQuals, StaffWindows),
    format(user_error, '[DEBUG] Checking staff ~w with quals ~w, windows ~w~n', [StaffId, StaffQuals, StaffWindows]),
    (   staff_has_qualifications(StaffQuals, RequiredQuals)
    ->  format(user_error, '[DEBUG] Staff ~w HAS required qualifications!~n', [StaffId])
    ;   (format(user_error, '[DEBUG] Staff ~w LACKS qualifications~n', [StaffId]), fail)
    ),
    (   staff_within_availability_window(Start, End, Day, StaffWindows)
    ->  format(user_error, '[DEBUG] Staff ~w IS within availability window~n', [StaffId])
    ;   (format(user_error, '[DEBUG] Staff ~w NOT within availability window~n', [StaffId]), fail)
    ),
    check_staff_available(StaffId, Start, End, Allocations),
    format(user_error, '[DEBUG] Staff ~w is available (not allocated)~n', [StaffId]).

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
schedule_all_vessels_acc([vessel(VesselId, ETA, ETD, _UC, _LC, _, _, AssignedDockId)|RestVessels], Day, Allocations, [Result|RestResults]) :-
    schedule_vessel(VesselId, ETA, ETD, Day, AssignedDockId, Allocations, Result, NewAllocations, _MinDuration),
    schedule_all_vessels_acc(RestVessels, Day, NewAllocations, RestResults).

% =============================================================================
% FIM DO MÓDULO
% =============================================================================
