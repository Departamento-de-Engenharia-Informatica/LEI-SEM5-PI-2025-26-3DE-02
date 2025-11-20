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
    \+ (
        member(alloc(_, _, _, StaffId, AllocStart, AllocEnd), Allocations),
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
    % Verificar se o intervalo está contido na janela
    (   EndMod > StartMod
    ->  % Operação não cruza meia-noite
        StartMod >= WinStart,
        EndMod =< WinEnd
    ;   % Operação cruza meia-noite OU staff trabalha o dia todo
        (   WinStart =< 0.1, WinEnd >= 23.9  % Staff trabalha 24h
        ->  true
        ;   % Verificar se pelo menos parte do intervalo está coberta
            (StartMod >= WinStart, WinStart >= WinEnd)
        ;   (EndMod =< WinEnd, WinEnd =< WinStart)
        )
    ).

% =============================================================================
% 2. BUSCA DA MENOR JANELA POSSÍVEL
% =============================================================================

% Tenta encontrar a menor janela (Start, End) dentro de [ETA, ETD] que satisfaça todas as restrições
% Estratégia: incrementar duração de 1 em 1 hora, começando por 1 hora
% AssignedDockId é a doca já atribuída ao vessel (não precisa procurar)
find_minimal_window(_VesselId, ETA, ETD, Day, AssignedDockId, Allocations, Start, End, MinDuration) :-
    % Definir duração mínima possível (1 hora)
    MinDuration = 1,
    % Tentar diferentes durações incrementalmente
    between(MinDuration, 24, Duration),  % Máximo de 24 horas de operação
    % Para cada duração, tentar diferentes horários de início
    MaxStart is ETD - Duration,
    between(ETA, MaxStart, Start),
    End is Start + Duration,
    End =< ETD,
    % Verificar se existe crane e staff disponíveis para este intervalo
    % A doca já está atribuída, apenas verifica se não há conflito
    check_dock_available(AssignedDockId, Start, End, Allocations),
    find_compatible_resources(Start, End, Day, AssignedDockId, Allocations, _Crane, _Staff),
    % Se encontrou, retorna (primeira solução = menor duração)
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
        Result = alloc(VesselId, AssignedDockId, CraneId, StaffId, Start, End),
        NewAllocations = [
            alloc(dock, AssignedDockId, Start, End),
            alloc(crane, CraneId, Start, End),
            alloc(staff, StaffId, Start, End)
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
