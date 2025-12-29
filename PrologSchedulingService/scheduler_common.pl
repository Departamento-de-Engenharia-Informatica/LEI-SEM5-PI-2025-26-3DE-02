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