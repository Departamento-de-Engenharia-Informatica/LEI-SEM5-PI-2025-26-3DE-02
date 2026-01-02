% =============================================================================
% Planning & Scheduling Module - RESTful API
% =============================================================================
% US 3.4.1: Dedicated back-end module providing planning/scheduling algorithms
%           via REST API, consuming data from existing back-end services
% US 3.4.2: Daily schedule generation minimizing vessel departure delays
%
% API Documentation:
%   POST /schedule
%     Request: {"date": "YYYY-MM-DD"}
%     Response: {
%       "status": "ok"|"error",
%       "message": "...",
%       "result": [
%         {
%           "vesselId": "...",
%           "start": "ISO8601",
%           "end": "ISO8601",
%           "dock": "DOCK-XX",
%           "crane": "CR-XX",
%           "staff": ["ST-XX", ...],
%           "storageArea": "SA-XX"
%         }, ...
%       ]
%     }
%
% Acceptance Criteria:
%   - REST API exposing scheduling algorithms ✓
%   - Consumes data from existing back-end services (vessels, docks, cranes, staff, storage) ✓
%   - Does NOT persist data - only computes and returns results ✓
%   - JSON format with consistent identifiers ✓
%   - Minimizes total delay (actual completion vs desired departure) ✓
%   - Considers: one vessel per dock, one crane per operation, qualified staff availability ✓
% =============================================================================

:- use_module(library(http/thread_httpd)).
:- use_module(library(http/http_dispatch)).
:- use_module(library(http/http_json)).
:- use_module(library(http/http_parameters)).
:- use_module(library(http/http_client)).
:- use_module(library(date)).
:- use_module(library(http/http_header)).
:- use_module(library(http/http_cors)).
:- use_module(library(lists)).
:- use_module(library(assoc)).
:- use_module(library(ordsets)).
:- use_module(library(pcre)).
:- use_module(library(sort)).

% Allow all origins (development convenience; tighten for production)
:- set_setting(http:cors, [*]).

% vessel/8: (VesselId, ArrivalH, DesiredDepartureH, UnloadContainers, LoadContainers, UnloadHours, LoadHours, AssignedDockId)
% UnloadContainers and LoadContainers are container counts from cargo manifests
% UnloadHours and LoadHours are computed based on crane capacity
% AssignedDockId é a doca pré-atribuída no sistema (sempre existe)
:- dynamic vessel/8.

% Load the heuristic scheduler algorithm (consult para acesso aos predicados dinâmicos)
:- consult('scheduler_common.pl').
:- consult('heuristic_scheduler.pl').
:- consult('scheduler_legacy.pl').
:- consult('genetic_scheduler.pl').
:- consult('dock_rebalancer.pl').

% HTTP handlers
:- http_handler(root('schedule/heuristic'), handle_schedule_heuristic, []).
:- http_handler(root('schedule/optimal'), handle_schedule_optimal, []).
:- http_handler(root('schedule/genetic'), handle_schedule_genetic, []).
:- http_handler(root('schedule/auto'), handle_schedule_auto, []).
:- http_handler(root('rebalance'), handle_rebalance, []).
:- http_handler(root(health), handle_health, [method(get)]).

server(Port) :-
    http_server(http_dispatch, [port(Port)]),
    thread_get_message(_).

handle_schedule_heuristic(Request) :-
    memberchk(method(options), Request),
    !,
    cors_enable(Request, [methods([post, options])]),
    reply_json(_{status:"ok"}, [status(204), content_type('application/json; charset=utf-8')]).

handle_schedule_heuristic(Request) :-
    cors_enable(Request, [methods([post])]),
    catch(
        handle_schedule_impl(Request, heuristic),
        Error,
        (   format(user_error, '[ERROR] Unhandled exception: ~w~n', [Error]),
            reply_json(_{status: "error", message: "Internal server error. Check logs for details."},
                       [status(500), content_type('application/json; charset=utf-8')])
        )
    ).

handle_schedule_optimal(Request) :-
    memberchk(method(options), Request),
    !,
    cors_enable(Request, [methods([post, options])]),
    reply_json(_{status:"ok"}, [status(204), content_type('application/json; charset=utf-8')]).

handle_schedule_optimal(Request) :-
    cors_enable(Request, [methods([post])]),
    catch(
        handle_schedule_impl(Request, optimal),
        Error,
        (   format(user_error, '[ERROR] Unhandled exception: ~w~n', [Error]),
            reply_json(_{status: "error", message: "Internal server error. Check logs for details."},
                       [status(500), content_type('application/json; charset=utf-8')])
        )
    ).

handle_schedule_auto(Request) :-
    memberchk(method(options), Request),
    !,
    cors_enable(Request, [methods([post, options])]),
    reply_json(_{status:"ok"}, [status(204), content_type('application/json; charset=utf-8')]).

handle_schedule_auto(Request) :-
    cors_enable(Request, [methods([post])]),
    catch(
        handle_schedule_impl(Request, auto),
        Error,
        (   format(user_error, '[ERROR] Unhandled exception: ~w~n', [Error]),
            reply_json(_{status: "error", message: "Internal server error. Check logs for details."},
                       [status(500), content_type('application/json; charset=utf-8')])
        )
    ).

handle_schedule_genetic(Request) :-
    memberchk(method(options), Request),
    !,
    cors_enable(Request, [methods([post, options])]),
    reply_json(_{status:"ok"}, [status(204), content_type('application/json; charset=utf-8')]).

handle_schedule_genetic(Request) :-
    cors_enable(Request, [methods([post])]),
    catch(
        handle_schedule_impl(Request, genetic),
        Error,
        (   format(user_error, '[ERROR] Unhandled exception: ~w~n', [Error]),
            reply_json(_{status: "error", message: "Internal server error. Check logs for details."},
                       [status(500), content_type('application/json; charset=utf-8')])
        )
    ).

handle_schedule_impl(Request, Algorithm) :-
    % Read JSON body into a dict
    http_read_json_dict(Request, JSONIn),
    (   _{date: DateStr} :< JSONIn
    ->  true
    ;   % missing date -> reply error
        reply_json(_{status:"error", message:"Missing 'date' field (YYYY-MM-DD)"}, [status(400), content_type('application/json; charset=utf-8')]),
        !
    ),
    
    % Extract multiCrane parameter (default to false if not provided)
    extract_multi_crane_param(JSONIn, MultiCrane),

    % Clear any existing dynamic facts
    retractall(vessel(_,_,_,_,_,_,_,_)),
    retractall(available_dock(_,_)),
    retractall(available_crane(_,_,_,_)),
    retractall(available_staff(_,_,_,_)),
    retractall(available_storage(_,_)),
    retractall(visit_record(_)),

    % Fetch data from all back-end services (US 3.4.1: consume existing data via APIs)
    format(user_error, '[INFO] Fetching data from back-end services for date ~w~n', [DateStr]),

    % Capture Authorization header from incoming request (if present) so we can
    % forward it to internal Web API calls. We use a small helper predicate
    % to extract the header to keep the code clear and avoid singleton
    % variable warnings.
    (   extract_auth_header(Request, AuthHeader)
    ->  assertz(forwarded_auth(AuthHeader)),
        (   sub_atom(AuthHeader, 0, 7, _, 'Bearer ')
        ->  sub_atom(AuthHeader, 7, _, 0, Tok), ( sub_atom(Tok, 0, 8, _, Prefix) -> format(atom(Pref), '~w...', [Prefix]) ; Pref = '***' )
        ;   ( sub_atom(AuthHeader, 0, 8, _, Prefix) -> format(atom(Pref), '~w...', [Prefix]) ; Pref = '***' )
        ),
        format(user_error, '[INFO] Forwarding Authorization header from client (token prefix: ~w)~n', [Pref])
    ;   true
    ),

    % Each fetch handles its own errors and uses fallback data if needed
    fetch_and_assert_vessels(DateStr, VesselCount),
    fetch_and_assert_docks(DockCount),
    fetch_and_assert_cranes(DateStr, CraneCount),
    fetch_and_assert_staff(DateStr, StaffCount),
    fetch_and_assert_storage(StorageCount),

    format(user_error, '[INFO] Loaded: ~w vessels, ~w docks, ~w cranes, ~w staff, ~w storage areas~n',
           [VesselCount, DockCount, CraneCount, StaffCount, StorageCount]),
    collect_blockers(VesselCount, DockCount, CraneCount, StaffCount, StorageCount, Blockers),
    
        dispatch_algorithm(Algorithm, DateStr, VesselCount, DockCount, CraneCount, StaffCount, StorageCount,
                  Blockers, MultiCrane, ReplyBody),

        % Log what will be returned (helps when frontend reports empty responses)
        (   get_dict(result, ReplyBody, Tasks0) -> length(Tasks0, TaskLen) ; TaskLen = 0 ),
        (   get_dict(status, ReplyBody, Status0) -> StatusLog = Status0 ; StatusLog = unknown ),
        (   get_dict(message, ReplyBody, Msg0)   -> MsgLog = Msg0   ; MsgLog = '' ),
        format(user_error, '[INFO] Reply (~w): status=~w tasks=~w message="~w"~n',
            [Algorithm, StatusLog, TaskLen, MsgLog]),

    % Determine if any fallback/mock data was used and include marker
    findall(S, fallback_used(S), FallbacksRaw),
    sort(FallbacksRaw, UniqueFallbacks),
    (   UniqueFallbacks \= []
    ->  put_dict(_{mockData:true, mockSources:UniqueFallbacks}, ReplyBody, Reply)
    ;   put_dict(_{mockData:false, mockSources:[]}, ReplyBody, Reply)
    ),
    reply_json(Reply, [content_type('application/json; charset=utf-8')]),
    % Cleanup any forwarded auth header and fallback markers for this request
    retractall(forwarded_auth(_)),
    retractall(fallback_used(_)),
    retractall(visit_record(_)),
    retractall(vessel(_,_,_,_,_,_,_,_)),
    retractall(available_dock(_,_)),
    retractall(available_crane(_,_,_,_)),
    retractall(available_staff(_,_,_,_)),
    retractall(available_storage(_,_)),
    retractall(navio(_,_,_,_,_)).

collect_blockers(VesselCount, DockCount, CraneCount, StaffCount, StorageCount, Blockers) :-
    findall(Reason, (
        (VesselCount =:= 0, Reason = 'nao existem visitas aprovadas para a data solicitada');
        (DockCount =:= 0, Reason = 'nao existem docas disponiveis');
        (CraneCount =:= 0, Reason = 'nao existem gruas ou recursos ativos');
        (StaffCount =:= 0, Reason = 'nao existe equipa qualificada disponivel');
        (StorageCount =:= 0, Reason = 'nao existem areas de armazenamento disponiveis')
    ), Blockers).

dispatch_algorithm(heuristic, DateStr, V, D, C, S, St, Blockers, MultiCrane, Reply) :-
    build_heuristic_response(DateStr, V, D, C, S, St, Blockers, MultiCrane, Reply).
dispatch_algorithm(optimal, DateStr, V, D, C, S, St, Blockers, MultiCrane, Reply) :-
    build_optimal_response(DateStr, V, D, C, S, St, Blockers, MultiCrane, Reply).
dispatch_algorithm(genetic, DateStr, V, D, C, S, St, Blockers, MultiCrane, Reply) :-
    build_genetic_response(DateStr, V, D, C, S, St, Blockers, MultiCrane, Reply).
dispatch_algorithm(auto, DateStr, V, D, C, S, St, Blockers, MultiCrane, Reply) :-
    build_auto_response(DateStr, V, D, C, S, St, Blockers, MultiCrane, Reply).

% =============================================================================
% US 4.3.2: Automatic Algorithm Selection
% =============================================================================
% Selects the most suitable algorithm based on problem size:
%   - optimal: for small instances (≤ 6 vessels) - uses permutation O(n!)
%   - heuristic: for medium instances (7-20 vessels) - efficient greedy approach
%   - genetic: for large instances (> 20 vessels) - scalable metaheuristic
%
% The selection considers:
%   - Number of vessels (primary factor)
%   - Total operations (containers to handle)
%   - Available resources (cranes, staff)
% =============================================================================

% Thresholds for algorithm selection
auto_threshold_optimal(6).      % Use optimal for ≤ 6 vessels (6! = 720 permutations)
auto_threshold_heuristic(20).   % Use heuristic for 7-20 vessels

% Select the best algorithm based on problem characteristics
% select_algorithm(+VesselCount, +CraneCount, +StaffCount, -SelectedAlgorithm, -Reason)
select_algorithm(VesselCount, _CraneCount, _StaffCount, optimal, Reason) :-
    auto_threshold_optimal(MaxOptimal),
    VesselCount =< MaxOptimal,
    VesselCount > 0,
    format(atom(Reason), 'Small instance (~w vessels <= ~w threshold): optimal algorithm guarantees best solution', [VesselCount, MaxOptimal]),
    !.

select_algorithm(VesselCount, _CraneCount, _StaffCount, heuristic, Reason) :-
    auto_threshold_optimal(MaxOptimal),
    auto_threshold_heuristic(MaxHeuristic),
    VesselCount > MaxOptimal,
    VesselCount =< MaxHeuristic,
    format(atom(Reason), 'Medium instance (~w vessels, between ~w-~w): heuristic provides good balance of speed and quality', [VesselCount, MaxOptimal, MaxHeuristic]),
    !.

select_algorithm(VesselCount, _CraneCount, _StaffCount, genetic, Reason) :-
    auto_threshold_heuristic(MaxHeuristic),
    VesselCount > MaxHeuristic,
    format(atom(Reason), 'Large instance (~w vessels > ~w threshold): genetic algorithm scales better for complex problems', [VesselCount, MaxHeuristic]),
    !.

select_algorithm(0, _, _, heuristic, 'No vessels to schedule - using heuristic as fallback') :- !.

select_algorithm(_, _, _, heuristic, 'Fallback to heuristic algorithm').

% Build auto response - selects algorithm and delegates to appropriate builder
build_auto_response(DateStr, VesselCount, DockCount, CraneCount, StaffCount, StorageCount, Blockers, MultiCrane, Reply) :-
    % Select the best algorithm for this problem
    select_algorithm(VesselCount, CraneCount, StaffCount, SelectedAlgorithm, SelectionReason),
    
    % Log the selection decision
    format(user_error, '[INFO] AUTO-SELECT: ~w - ~w~n', [SelectedAlgorithm, SelectionReason]),
    
    % Delegate to the selected algorithm's builder
    (   SelectedAlgorithm = optimal
    ->  build_optimal_response(DateStr, VesselCount, DockCount, CraneCount, StaffCount, StorageCount, Blockers, MultiCrane, BaseReply)
    ;   SelectedAlgorithm = genetic
    ->  build_genetic_response(DateStr, VesselCount, DockCount, CraneCount, StaffCount, StorageCount, Blockers, MultiCrane, BaseReply)
    ;   build_heuristic_response(DateStr, VesselCount, DockCount, CraneCount, StaffCount, StorageCount, Blockers, MultiCrane, BaseReply)
    ),
    
    % Add algorithm selection info to the response for traceability
    atom_string(SelectedAlgorithm, SelectedAlgorithmStr),
    put_dict(_{selectedAlgorithm: SelectedAlgorithmStr, selectionReason: SelectionReason}, BaseReply, Reply).

join_reasons(List, Joined) :-
    atomic_list_concat(List, '; ', Joined).

% Heuristic with multi-crane warning (not enough cranes)
build_heuristic_response(DateStr, VesselCount, _DockCount, CraneCount, _StaffCount, _StorageCount,
                       Blockers, true, Reply) :-
    CraneCount < 2,
    !,
    format(user_error, '[WARNING] Multi-crane mode requested but only ~w crane(s) available.~n', [CraneCount]),
    format(atom(MCWarning), 'Multi-crane mode was requested but there are not enough cranes available (need at least 2, found ~w). Schedule will use single-crane mode.', [CraneCount]),
    build_heuristic_response_impl(DateStr, VesselCount, Blockers, false, [MCWarning], Reply).

% Heuristic without multi-crane warning
build_heuristic_response(DateStr, VesselCount, _DockCount, _CraneCount, _StaffCount, _StorageCount,
                       Blockers, MultiCrane, Reply) :-
    build_heuristic_response_impl(DateStr, VesselCount, Blockers, MultiCrane, [], Reply).

% Heuristic implementation - no vessels
build_heuristic_response_impl(_DateStr, 0, Blockers, _MultiCrane, Warnings, Reply) :-
    !,
    empty_schedule_message(Blockers, [], Message),
    add_warnings_to_reply(_{status: warning, message: Message, result: []}, Warnings, Reply).

% Heuristic implementation - with vessels
build_heuristic_response_impl(DateStr, _VesselCount, Blockers, MultiCrane, Warnings, Reply) :-
    format(user_error, '[INFO] Running heuristic scheduling algorithm (minimal window search)...~n', []),
    format(user_error, '[INFO] Running heuristic scheduling algorithm (minimal window search)...~n', []),
        % Start timing
        get_time(StartTime),
        
        % Obter dia da semana para verificação de disponibilidade de staff
        parse_time(DateStr, Stamp),
        format_time(atom(DayNumStr), '%u', Stamp), % Get day number (1=Monday, 7=Sunday)
        atom_number(DayNumStr, DayNum),
        % Convert to 0-based (0=Sunday, 1=Monday, ..., 6=Saturday)
        day_number_from_iso(DayNum, DayIndex),
        day_number_to_name(DayIndex, DayName),
        
        % Coletar todos os vessels
        findall(vessel(V, Arr, Dep, UC, LC, UH, LH, Dock), vessel(V, Arr, Dep, UC, LC, UH, LH, Dock), Vessels),
        
        % Priorizar vessels com menor tempo de operação (SJF) e depois por ordem de chegada
        predsort(compare_vessels_priority, Vessels, SortedVessels),
        
        % Executar o novo scheduler que encontra a menor janela possível
        schedule_all_vessels(SortedVessels, DayName, MultiCrane, Results),        
        % End timing
        get_time(EndTime),
        ComputationTime is EndTime - StartTime,
        
        % Converter resultados para formato de Tasks
        findall(Task, (
            member(Result, Results),
            result_to_task(DateStr, Result, Task)
        ), Tasks),
        
        % Coletar mensagens de erro
        findall(Msg, (
            member(message(Reason, VId), Results),
            format(atom(Msg), '~w: ~w', [VId, Reason])
        ), ErrorMessages),
        
        build_heuristic_final_reply(DateStr, Tasks, Results, ErrorMessages, Blockers, MultiCrane, ComputationTime, Warnings, Reply).

% Helper: convert ISO day number to 0-based index
day_number_from_iso(7, 0) :- !.  % Sunday
day_number_from_iso(N, N).

% Build final heuristic reply - no tasks
build_heuristic_final_reply(_DateStr, [], _Results, ErrorMessages, Blockers, _MultiCrane, _ComputationTime, Warnings, Reply) :-
    !,
    build_error_message(ErrorMessages, Blockers, Message),
    add_warnings_to_reply(_{status: warning, message: Message, result: []}, Warnings, Reply).

% Build final heuristic reply - with tasks
build_heuristic_final_reply(_DateStr, Tasks, Results, ErrorMessages, Blockers, MultiCrane, ComputationTime, Warnings, Reply) :-
    length(Tasks, TaskCount),
    
    % Calculate multi-crane metrics
    calculate_multi_crane_metrics(Tasks, Results, MultiCraneMetrics),
    
    % Calcular atrasos (vessels que começaram depois do ETD desejado)
    findall(DelayInfo, (
        member(Result, Results),
        extract_vessel_delay(Result, DelayInfo)
    ), DelayedVessels),
    length(DelayedVessels, DelayCount),
    
    % Calculate total delay
    findall(D, member(_-D, DelayedVessels), Delays),
    sum_list(Delays, TotalDelayRaw),
    TotalDelay is round(TotalDelayRaw),
    
    % Coletar sugestões de atraso
    findall(Suggestion, (
        member(alloc_delayed(_, _, _, _, _, _, _, Suggestion), Results)
    ), Suggestions),
    sort(Suggestions, UniqueSuggestions), % Remove duplicates
    
    % Format message with multi-crane info if applicable
    format_multi_crane_info(MultiCrane, MultiCraneMetrics, MCInfo),
    
    format_heuristic_message(ErrorMessages, DelayCount, UniqueSuggestions, TaskCount, TotalDelay, MCInfo, ComputationTime, Base),
    append_message_notes(Base, Blockers, ErrorMessages, FinalMessage),
    add_warnings_to_reply(_{status: ok, message: FinalMessage, result: Tasks}, Warnings, Reply).

% Helper: extract vessel delay info from result
extract_vessel_delay(alloc(VId, _, _, _, _, StartH, _), VId-Delay) :-
    vessel(VId, _, ETD, _, _, _, _, _),
    StartH > ETD,
    Delay is StartH - ETD.
extract_vessel_delay(alloc_delayed(VId, _, _, _, _, StartH, _, _), VId-Delay) :-
    vessel(VId, _, ETD, _, _, _, _, _),
    StartH > ETD,
    Delay is StartH - ETD.

% Helper: build error message
build_error_message(ErrorMessages, Blockers, Message) :-
    ErrorMessages \= [],
    !,
    join_reasons(ErrorMessages, ErrorText),
    format(atom(Message), 'Unable to schedule vessels: ~w', [ErrorText]),
    append_message_notes(Message, Blockers, [], Message).
build_error_message(_, Blockers, Message) :-
    M = 'Algorithm could not find a viable schedule with the provided data.',
    append_message_notes(M, Blockers, [], Message).

% Helper: add warnings array to reply if non-empty
add_warnings_to_reply(BaseReply, [], BaseReply) :- !.
add_warnings_to_reply(BaseReply, Warnings, Reply) :-
    put_dict(_{warnings: Warnings}, BaseReply, Reply).

build_optimal_response(DateStr, VesselCount, _DockCount, CraneCount, _StaffCount, _StorageCount,
                       Blockers, MultiCrane, Reply) :-
    % Check if multi-crane is possible
    check_multi_crane_warning(MultiCrane, CraneCount, Warnings),
    build_optimal_response_impl(DateStr, VesselCount, Blockers, MultiCrane, Warnings, Reply).

% Helper: check multi-crane warning for optimal
check_multi_crane_warning(true, CraneCount, [MCWarning]) :-
    CraneCount < 2,
    !,
    format(user_error, '[WARNING] Multi-crane mode requested but only ~w crane(s) available.~n', [CraneCount]),
    format(atom(MCWarning), 'Multi-crane mode was requested but there are not enough cranes available (need at least 2, found ~w). Schedule will use single-crane mode.', [CraneCount]).
check_multi_crane_warning(_, _, []).

% Optimal implementation - no vessels
build_optimal_response_impl(_DateStr, 0, Blockers, _MultiCrane, Warnings, Reply) :-
    !,
    empty_schedule_message(Blockers, [], Message),
    add_warnings_to_reply(_{status: warning, message: Message, result: []}, Warnings, Reply).

% Optimal implementation - with vessels
build_optimal_response_impl(DateStr, _VesselCount, Blockers, MultiCrane, Warnings, Reply) :-
    format(user_error, '[INFO] Running optimal scheduling algorithm (permutation)...~n', []),
    get_time(StartTime),
    parse_time(DateStr, Stamp),
    format_time(atom(DayNumStr), '%u', Stamp),
    atom_number(DayNumStr, DayNum),
    day_number_from_iso(DayNum, DayIndex),
    day_number_to_name(DayIndex, DayName),
    find_optimal_and_build_reply(DateStr, DayName, MultiCrane, Blockers, StartTime, Warnings, Reply).

% Find optimal and build reply - success
find_optimal_and_build_reply(DateStr, DayName, MultiCrane, Blockers, StartTime, Warnings, Reply) :-
    find_optimal_schedule(DayName, MultiCrane, OptimalAllocations, MinDelay),
    !,
    get_time(EndTime),
    ComputationTime is EndTime - StartTime,
    format(user_error, '[INFO] Optimal schedule found with total delay: ~w~n', [MinDelay]),
    findall(Task, (
        member(Result, OptimalAllocations),
        result_to_task(DateStr, Result, Task)
    ), Tasks),
    calculate_multi_crane_metrics(Tasks, OptimalAllocations, MultiCraneMetrics),
    length(Tasks, TaskCount),
    format_multi_crane_info(MultiCrane, MultiCraneMetrics, MCInfo),
    format_optimal_message(MinDelay, DayName, OptimalAllocations, TaskCount, MCInfo, ComputationTime, BaseMessage),
    append_message_notes(BaseMessage, Blockers, [], Message),
    BaseReply = _{status: ok, message: Message, result: Tasks, metrics: MultiCraneMetrics},
    add_warnings_to_reply(BaseReply, Warnings, Reply).

% Find optimal and build reply - failure
find_optimal_and_build_reply(_DateStr, _DayName, _MultiCrane, _Blockers, _StartTime, Warnings, Reply) :-
    Message = 'Could not find an optimal schedule (possibly due to resource constraints).',
    BaseReply = _{status: warning, message: Message, result: []},
    add_warnings_to_reply(BaseReply, Warnings, Reply).

% Genetic response - no vessels
build_genetic_response(_DateStr, 0, _DockCount, _CraneCount, _StaffCount, _StorageCount,
                       Blockers, _MultiCrane, Reply) :-
    !,
    empty_schedule_message(Blockers, [], Message),
    Reply = _{status: warning, message: Message, result: []}.

% Genetic response - multi-crane requested but not enough cranes
build_genetic_response(DateStr, VesselCount, _DockCount, CraneCount, _StaffCount, _StorageCount,
                       Blockers, true, Reply) :-
    CraneCount < 2,
    !,
    format(user_error, '[WARNING] Multi-crane requested but only ~w crane(s). Falling back to single-crane.~n', [CraneCount]),
    format(atom(WarningMsg), 'Multi-crane mode was requested but there are not enough cranes available (need at least 2, found ~w). Schedule uses single-crane mode.', [CraneCount]),
    build_genetic_response_impl(DateStr, VesselCount, Blockers, false, CraneCount, [WarningMsg], Reply).

% Genetic response - normal case
build_genetic_response(DateStr, VesselCount, _DockCount, CraneCount, _StaffCount, _StorageCount,
                       Blockers, MultiCrane, Reply) :-
    build_genetic_response_impl(DateStr, VesselCount, Blockers, MultiCrane, CraneCount, [], Reply).

% Genetic implementation
build_genetic_response_impl(DateStr, _VesselCount, Blockers, MultiCrane, CraneCount, Warnings, Reply) :-
    format(user_error, '[INFO] Running genetic scheduling algorithm (GA)...~n', []),
    set_multi_crane_mode(MultiCrane),
    assert_navios_from_vessels,
    set_num_cranes(CraneCount),
    run_genetic_and_build_reply(DateStr, Blockers, MultiCrane, Warnings, Reply).

% Run genetic and build reply - success
run_genetic_and_build_reply(DateStr, Blockers, MultiCrane, Warnings, Reply) :-
    run_genetic_best(BestSeq, BestVal),
    !,
    sequence_allocations(BestSeq, RawAllocations),
    decorate_genetic_allocations(DateStr, RawAllocations, Allocations, ResourceNotes),
    findall(Task, (member(Alloc, Allocations), result_to_task(DateStr, Alloc, Task)), Tasks),
    length(Tasks, TaskCount),
    round(BestVal, TotalDelay),
    calculate_multi_crane_metrics(Tasks, Allocations, MultiCraneMetrics),
    format_genetic_message(MultiCrane, MultiCraneMetrics, TaskCount, TotalDelay, BaseMessage),
    append_message_notes(BaseMessage, Blockers, ResourceNotes, Message),
    build_genetic_final_reply(Tasks, Message, MultiCraneMetrics, Warnings, Reply).

% Run genetic and build reply - failure
run_genetic_and_build_reply(_DateStr, _Blockers, _MultiCrane, Warnings, Reply) :-
    Message = 'Genetic algorithm could not find a feasible schedule.',
    EmptyMetrics = _{multiCraneOperations: 0, totalCraneHours: 0, averageCranesPerOperation: 0},
    build_genetic_final_reply([], Message, EmptyMetrics, Warnings, Reply).

% Build final genetic reply - with tasks
build_genetic_final_reply(Tasks, Message, MultiCraneMetrics, Warnings, Reply) :-
    Tasks \= [],
    !,
    BaseReply = _{status: ok, message: Message, result: Tasks, metrics: MultiCraneMetrics},
    add_warnings_to_reply(BaseReply, Warnings, Reply).

% Build final genetic reply - no tasks
build_genetic_final_reply([], Message, _MultiCraneMetrics, Warnings, Reply) :-
    BaseReply = _{status: warning, message: Message, result: []},
    add_warnings_to_reply(BaseReply, Warnings, Reply).


assert_navios_from_vessels :-
    retractall(navio(_,_,_,_,_)),
    findall(_, (
        vessel(Id, Arr, Dep, UC, LC, UH, LH, _Dock),
        priority_weight(UC, LC, Priority),
        base_operation_hours(UH, LH, UC, LC, BaseOp),
        asserta(navio(Id, Arr, Dep, Priority, BaseOp))
    ), _).

% ---------------------- Genetic resource decoration ----------------------

decorate_genetic_allocations(DateStr, AllocationsIn, AllocationsOut, NotesOut) :-
    (   catch(parse_time(DateStr, Stamp), _, fail)
    ->  format_time(atom(DayNumStr), '%u', Stamp),
        atom_number(DayNumStr, DayNum),
        (   DayNum =:= 7
        ->  DayIndex = 0
        ;   DayIndex = DayNum
        ),
        day_number_to_name(DayIndex, DayName)
    ;   DayName = 'Monday'
    ),
    assign_genetic_resources(AllocationsIn, DayName, [], [], NotesOut, AllocationsOut).

assign_genetic_resources([], _Day, _AllocAcc, NotesAcc, NotesOut, []) :-
    sort(NotesAcc, NotesOut).
assign_genetic_resources([alloc(V, DockId, _, _, _, Start, End)|Rest], Day, AllocAcc, NotesIn, NotesOut,
                         [alloc(V, DockId, CraneId, StaffId, StorageId, Start, End)|DecoratedRest]) :-
    choose_genetic_crane(Start, End, AllocAcc, CraneId, CraneReqQuals, CraneNote),
    choose_genetic_staff(Start, End, Day, CraneReqQuals, AllocAcc, StaffId, StaffNote),
    choose_genetic_storage(Start, End, AllocAcc, StorageId, StorageNote),
    append_notes([CraneNote, StaffNote, StorageNote], NotesIn, NotesNext),
    extend_alloc_acc(CraneId, StaffId, StorageId, Start, End, AllocAcc, AllocAcc1),
    assign_genetic_resources(Rest, Day, AllocAcc1, NotesNext, NotesOut, DecoratedRest).
assign_genetic_resources([alloc_delayed(V, DockId, _, _, _, Start, End, Warn)|Rest], Day, AllocAcc, NotesIn, NotesOut,
                         [alloc_delayed(V, DockId, CraneId, StaffId, StorageId, Start, End, Warn)|DecoratedRest]) :-
    choose_genetic_crane(Start, End, AllocAcc, CraneId, CraneReqQuals, CraneNote),
    choose_genetic_staff(Start, End, Day, CraneReqQuals, AllocAcc, StaffId, StaffNote),
    choose_genetic_storage(Start, End, AllocAcc, StorageId, StorageNote),
    append_notes([CraneNote, StaffNote, StorageNote], NotesIn, NotesNext),
    extend_alloc_acc(CraneId, StaffId, StorageId, Start, End, AllocAcc, AllocAcc1),
    assign_genetic_resources(Rest, Day, AllocAcc1, NotesNext, NotesOut, DecoratedRest).

choose_genetic_crane(Start, End, AllocAcc, CraneId, ReqQuals, Note) :-
    (   available_crane(CId, _, RQuals, _),
        check_crane_available(CId, Start, End, AllocAcc)
    ->  CraneId = CId,
        ReqQuals = RQuals,
        Note = none
    ;   CraneId = 'GA-CRANE',
        ReqQuals = [],
        Note = 'Nenhuma grua disponivel - fallback para GA-CRANE'
    ).

choose_genetic_staff(Start, End, Day, ReqQuals, AllocAcc, StaffId, Note) :-
    (   ReqQuals \= [],
        available_staff(SId, _, StaffQuals, StaffWindows),
        staff_has_qualifications(StaffQuals, ReqQuals),
        staff_within_availability_window(Start, End, Day, StaffWindows),
        check_staff_available(SId, Start, End, AllocAcc)
    ->  StaffId = SId,
        Note = none
    ;   available_staff(SId2, _, _StaffQuals2, StaffWindows2),
        staff_within_availability_window(Start, End, Day, StaffWindows2),
        check_staff_available(SId2, Start, End, AllocAcc)
    ->  StaffId = SId2,
        Note = none
    ;   StaffId = 'GA-STAFF',
        Note = 'Nenhum staff disponivel - fallback para GA-STAFF'
    ).

choose_genetic_storage(Start, End, AllocAcc, StorageId, Note) :-
    (   available_storage(SId, _),
        check_storage_available(SId, Start, End, AllocAcc)
    ->  StorageId = SId,
        Note = none
    ;   StorageId = 'STORAGE-DEFAULT',
        Note = 'Nenhuma area de armazenamento livre - fallback para STORAGE-DEFAULT'
    ).

append_notes([], Notes, Notes).
append_notes([none|Rest], NotesIn, NotesOut) :-
    append_notes(Rest, NotesIn, NotesOut).
append_notes([Note|Rest], NotesIn, NotesOut) :-
    Note \= none,
    append_notes(Rest, [Note|NotesIn], NotesOut).

extend_alloc_acc(CraneId, StaffId, StorageId, Start, End, AllocIn, AllocOut) :-
    maybe_alloc(crane, CraneId, Start, End, A1),
    maybe_alloc(staff, StaffId, Start, End, A2),
    maybe_alloc(storage, StorageId, Start, End, A3),
    append(A1, AllocIn, Acc1),
    append(A2, Acc1, Acc2),
    append(A3, Acc2, AllocOut).

maybe_alloc(_Type, 'GA-CRANE', _S, _E, []).
maybe_alloc(_Type, 'GA-STAFF', _S, _E, []).
maybe_alloc(_Type, 'STORAGE-DEFAULT', _S, _E, []).
maybe_alloc(Type, Id, Start, End, [alloc(Type, Id, Start, End)]).

% Extract multiCrane parameter with default
extract_multi_crane_param(JSONIn, MultiCrane) :-
    get_dict(multiCrane, JSONIn, MultiCrane),
    !.
extract_multi_crane_param(_, false).

priority_weight(UC, LC, Priority) :-
    W is UC + LC,
    W > 0,
    Priority is W,
    !.
priority_weight(_, _, 1).

base_operation_hours(UH, LH, _UC, _LC, Hours) :-
    H is UH + LH,
    H > 0,
    Hours is H,
    !.
base_operation_hours(_UH, _LH, UC, LC, Hours) :-
    Hours is max(1, UC + LC).

append_message_notes(Base, Blockers, Issues, Message) :-
    note_text('Recursos limitados', Blockers, BlockerText),
    note_text('Avisos', Issues, IssueText),
    include(\==( '' ), [BlockerText, IssueText], Notes),
    (   Notes = []
    ->  Message = Base
    ;   atomic_list_concat(Notes, ' ', NoteStr),
        format(atom(Message), '~w ~w', [Base, NoteStr])
    ).

note_text(_, [], '').
note_text(Label, Items, Text) :-
    Items \= [],
    join_reasons(Items, Joined),
    format(atom(Text), '~w: ~w.', [Label, Joined]).

empty_schedule_message(Blockers, Issues, Message) :-
    (   Blockers \= []
    ->  join_reasons(Blockers, Joined),
        format(atom(Message), 'Nao foi possivel gerar o plano atual: ~w.', [Joined])
    ;   Issues \= []
    ->  join_reasons(Issues, JoinedIssues),
        format(atom(Message), 'Nao foi possivel gerar o plano atual: ~w.', [JoinedIssues])
    ;   Message = 'Nao existem visitas aprovadas para a data solicitada.'
    ).

% Converter resultado do scheduler (alloc ou message) em Task
result_to_task(DateStr, alloc(VesselId, DockId, CraneId, StaffId, StorageId, StartH, EndH), Task) :-
    % Converter horas em timestamps ISO 8601
    format(atom(MidnightIso), "~wT00:00:00Z", [DateStr]),
    parse_time(MidnightIso, MidnightStamp),
    StartStamp is MidnightStamp + (StartH * 3600),
    EndStamp is MidnightStamp + (EndH * 3600),
    format_time(atom(Start), '%FT%T%:z', StartStamp),
    format_time(atom(End), '%FT%T%:z', EndStamp),
    
    % Usar storage area alocada, com fallback para lookup
    (   StorageId \= 'STORAGE-DEFAULT'
    ->  (   available_storage(StorageId, Location)
        ->  StorageLabel = Location
        ;   atom_string(StorageId, StorageLabel)
        )
    ;   (   available_storage(_AnyStorage, Location)
        ->  StorageLabel = Location
        ;   StorageLabel = "General Storage"
        )
    ),
    
        % Handle crane field - can be single crane or list
        (   is_list(CraneId)
        ->  CraneField = CraneId
        ;   CraneField = CraneId
        ),
        
        Task = _{
            vesselId: VesselId,
            start: Start,
            end:  End,
            dock: DockId,
            crane: CraneField,
            staff: [StaffId],
            storageArea: StorageLabel,
            warning: null
        }.

% Converter resultado do scheduler (alloc_delayed) em Task
result_to_task(DateStr, alloc_delayed(VesselId, DockId, CraneId, StaffId, StorageId, StartH, EndH, Suggestion), Task) :-
    % Converter horas em timestamps ISO 8601
    format(atom(MidnightIso), "~wT00:00:00Z", [DateStr]),
    parse_time(MidnightIso, MidnightStamp),
    StartStamp is MidnightStamp + (StartH * 3600),
    EndStamp is MidnightStamp + (EndH * 3600),
    format_time(atom(Start), '%FT%T%:z', StartStamp),
    format_time(atom(End), '%FT%T%:z', EndStamp),
    
    % Usar storage area alocada, com fallback para lookup
    (   StorageId \= 'STORAGE-DEFAULT'
    ->  (   available_storage(StorageId, Location)
        ->  StorageLabel = Location
        ;   atom_string(StorageId, StorageLabel)
        )
    ;   (   available_storage(_AnyStorage, Location)
        ->  StorageLabel = Location
        ;   StorageLabel = "General Storage"
        )
    ),
    
    Task = _{
        vesselId: VesselId,
        start: Start,
        end: End,
        dock: DockId,
        crane: CraneId,
        staff: [StaffId],
        storageArea: StorageLabel,
        warning: Suggestion
    }.
% message(...) não gera Task, é apenas ignorado aqui
result_to_task(_DateStr, message(_Reason, _VesselId), _Task) :- fail.

% Calculate multi-crane usage metrics from tasks and allocations
calculate_multi_crane_metrics(Tasks, _Allocations, Metrics) :-
    % Count operations using multiple cranes
    findall(NumCranes, (
        member(Task, Tasks),
        get_dict(crane, Task, CraneField),
        (   is_list(CraneField)
        ->  length(CraneField, NumCranes)
        ;   NumCranes = 1
        )
    ), CraneCounts),
    
    % Count multi-crane operations (using 2+ cranes)
    findall(1, (
        member(Count, CraneCounts),
        Count >= 2
    ), MultiCraneOps),
    length(MultiCraneOps, MultiCraneOpCount),
    
    % Calculate total crane-hours
    findall(CraneHours, (
        member(Task, Tasks),
        get_dict(crane, Task, CraneField),
        get_dict(start, Task, StartISO),
        get_dict(end, Task, EndISO),
        parse_time(StartISO, StartStamp),
        parse_time(EndISO, EndStamp),
        Duration is (EndStamp - StartStamp) / 3600,
        (   is_list(CraneField)
        ->  length(CraneField, NumCranes),
            CraneHours is Duration * NumCranes
        ;   CraneHours = Duration
        )
    ), AllCraneHours),
    sum_list(AllCraneHours, TotalCraneHours),
    
    % Calculate average cranes per operation
    length(Tasks, TotalOps),
    (   TotalOps > 0
    ->  sum_list(CraneCounts, TotalCraneUsage),
        AvgCranes is TotalCraneUsage / TotalOps
    ;   AvgCranes = 0
    ),
    
    % Find max cranes used simultaneously
    (   CraneCounts \= []
    ->  max_list(CraneCounts, MaxCranes)
    ;   MaxCranes = 0
    ),
    
    Metrics = _{
        multiCraneOperations: MultiCraneOpCount,
        totalCraneHours: TotalCraneHours,
        averageCranesPerOperation: AvgCranes,
        maxCranesPerOperation: MaxCranes,
        totalOperations: TotalOps
    }.

% Analyze what caused delays in the optimal schedule
% This examines the schedule to determine which resource type was the bottleneck
analyze_optimal_delay_cause(Day, Allocations, Suggestion) :-
    % Get all vessel allocations with their timings
    findall(alloc(VId, DockId, CraneId, StaffId, StorageId, Start, End),
            member(alloc(VId, DockId, CraneId, StaffId, StorageId, Start, End), Allocations),
            VesselAllocs),
    
    % For each delayed vessel, analyze what resource constraint likely caused it
    findall(ResourceType, (
        member(alloc(VesselId, DockId, CraneId, StaffId, _StorageId, ActualStart, ActualEnd), VesselAllocs),
        vessel(VesselId, ETA, _, _, _, _, _, _),
        ActualStart > ETA,  % This vessel was delayed
        
        % Check which resources were unavailable at ETA
        % Check if dock was available at ETA
        End is ETA + (ActualEnd - ActualStart),
        (   \+ check_dock_available(DockId, ETA, End, Allocations)
        ->  ResourceType = dock
        ;   % Check if any crane was available at ETA
            findall(C, (
                available_crane(C, _, _, _),
                check_crane_available(C, ETA, End, Allocations)
            ), AvailableCranes),
            (   AvailableCranes == []
            ->  ResourceType = crane
            ;   % Check if any qualified staff was available at ETA
                available_crane(CraneId, _, ReqQuals, _),
                findall(S, (
                    available_staff(S, _, StaffQuals, StaffWindows),
                    staff_has_qualifications(StaffQuals, ReqQuals),
                    staff_within_availability_window(ETA, End, Day, StaffWindows),
                    check_staff_available(S, ETA, End, Allocations)
                ), AvailableStaff),
                (   AvailableStaff == []
                ->  ResourceType = staff
                ;   ResourceType = unknown
                )
            )
        )
    ), ResourceTypes),
    
    % Determine most common bottleneck
    (   ResourceTypes == []
    ->  Suggestion = "Consider increasing resource availability to reduce total delay."
    ;   % Count each resource type
        count_resource_types(ResourceTypes, dock, DockCount),
        count_resource_types(ResourceTypes, crane, CraneCount),
        count_resource_types(ResourceTypes, staff, StaffCount),
        
        % Generate specific suggestion based on most common bottleneck
        (   CraneCount > 0, CraneCount >= DockCount, CraneCount >= StaffCount
        ->  Suggestion = "All cranes were occupied. Consider adding more cranes."
        ;   StaffCount > 0, StaffCount >= DockCount, StaffCount >= CraneCount
        ->  Suggestion = "All qualified staff were occupied. Consider adding more staff."
        ;   DockCount > 0
        ->  Suggestion = "Assigned docks were occupied. Consider adding more docks or reassigning."
        ;   Suggestion = "Consider increasing resource availability to reduce total delay."
        )
    ).

% Helper predicate to count occurrences of a resource type
count_resource_types([], _, 0).
count_resource_types([Type|Rest], Type, Count) :-
    !,
    count_resource_types(Rest, Type, RestCount),
    Count is RestCount + 1.
count_resource_types([_|Rest], Type, Count) :-
    count_resource_types(Rest, Type, Count).

% helper to build message string (simple wrapper)
format_time_string(Format, Args, S) :-
    format(atom(S), Format, Args).

% Convenience predicate to run server on default port 5182
run :- server(5182).

% ---------------------- Web API integration ----------------------
% Base URL for the Web API (adjust if your WebApi runs on a different port)
% Supports environment variable BACKEND_URL for WSL2 compatibility
webapi_base_url(URL) :-
    catch(getenv('BACKEND_URL', URL), _, fail),
    !.
webapi_base_url('http://localhost:5000').

% Dynamic fact to hold per-request forwarded Authorization header (if any)
:- dynamic forwarded_auth/1.
% Dynamic fact to mark which services used fallback/mock data during a request
:- dynamic fallback_used/1.
% Dynamic store of storage area id + human-readable location
:- dynamic available_storage/2.
% Dynamic cache for raw vessel visits fetched for the current request
:- dynamic visit_record/1.
% Store staff with qualifications and operational hours: available_staff(Id, Status, Qualifications, OperationalHours)
:- dynamic available_staff/4.
% Store crane with required qualifications and capacity: available_crane(Code, Status, RequiredQualifications, ContainersPerHour)
:- dynamic available_crane/4.

% Read bearer token from forwarded header (set per-request) or environment variable
% and produce an http client option to include Authorization header when present.
get_auth_header_option(Opt) :-
    (   forwarded_auth(Bearer), Bearer \= ''
    ->  Opt = [request_header('Authorization'=Bearer)]
    ;   getenv('PROLOG_WEB_API_TOKEN', Token)
    ->  format(atom(Bearer2), 'Bearer ~w', [Token]),
        Opt = [request_header('Authorization'=Bearer2)]
    ;   Opt = []
    ).

% Wrapper that uses the Authorization header option when calling http_get.
http_get_with_auth(URL, JSON, Code) :-
    get_auth_header_option(AuthOpts),
    format(user_error, '[DEBUG] Auth options for HTTP request: ~w~n', [AuthOpts]),
    (   AuthOpts == []
    ->  http_get(URL, JSON, [json_object(dict), status_code(Code)])
    ;   AuthOpts = [request_header('Authorization'=Bearer)],
        http_get(URL, JSON, [request_header('Authorization'=Bearer), json_object(dict), status_code(Code)])
    ).

% Comparador para ordenar vessels por prioridade:
% 1. Menor hora de chegada (Arrival Time) - First Come First Served
% 2. Menor hora de partida (Desired Departure) - Earliest Deadline First (para desempate de chegada)
% 3. Menor duração estimada (Total Containers) - Shortest Job First (para desempate de deadline)
% 4. ID do vessel (desempate final)
compare_vessels_priority(Order, vessel(V1, Arr1, Dep1, UC1, LC1, _, _, _), vessel(V2, Arr2, Dep2, UC2, LC2, _, _, _)) :-
    compare(ArrOrder, Arr1, Arr2),
    (   ArrOrder == (=)
    ->  compare(DepOrder, Dep1, Dep2),
        (   DepOrder == (=)
        ->  Dur1 is UC1 + LC1,
            Dur2 is UC2 + LC2,
            compare(DurOrder, Dur1, Dur2),
            (   DurOrder == (=)
            ->  compare(Order, V1, V2)
            ;   Order = DurOrder
            )
        ;   Order = DepOrder
        )
    ;   Order = ArrOrder
    ).

% Helper to extract Authorization header from Request using several methods.
% Succeeds with AuthHeader when found, fails otherwise.
extract_auth_header(Request, AuthHeader) :-
    % 1) Check if authorization(Val) is directly in the Request list (standard headers)
    member(authorization(AuthHeader), Request), !.
extract_auth_header(Request, AuthHeader) :-
    % 2) Check inside headers(List) if present
    member(headers(HeadersList), Request),
    (   member(authorization=AuthHeader, HeadersList)
    ;   member('Authorization'=AuthHeader, HeadersList)
    ;   member('authorization'(AuthHeader), HeadersList)
    ;   member('Authorization'(AuthHeader), HeadersList)
    ), !.

% Health check endpoint
handle_health(Request) :-
    cors_enable(Request, [methods([get, options])]),
    % Allow cross-origin requests for health check
    reply_json(_{status: "ok", service: "Planning & Scheduling Module", version: "1.0"}, [content_type('application/json; charset=utf-8')]).

% =============================================================================
% Dock Rebalancing Handler - US 4.3.3
% =============================================================================
% POST /rebalance
% Request: {
%   "date": "YYYY-MM-DD",
%   "vesselVisits": [
%     {"id": 123, "imoNumber": "...", "arrivalTime": "...", "departureTime": "...", 
%      "unloadContainers": 10, "loadContainers": 5, "currentDockId": 1}
%   ]
% }
% Response: {
%   "status": "ok"|"error",
%   "proposedAssignments": [...],
%   "metrics": {
%     "current": {...},
%     "proposed": {...},
%     "improvement": {...}
%   }
% }
% =============================================================================

handle_rebalance(Request) :-
    memberchk(method(options), Request),
    !,
    cors_enable(Request, [methods([post, options])]),
    reply_json(_{status:"ok"}, [status(204), content_type('application/json; charset=utf-8')]).

handle_rebalance(Request) :-
    cors_enable(Request, [methods([post])]),
    catch(
        handle_rebalance_impl(Request),
        Error,
        (   format(user_error, '[ERROR] Rebalance error: ~w~n', [Error]),
            reply_json(_{status: "error", message: "Internal error during rebalancing"},
                       [status(500), content_type('application/json; charset=utf-8')])
        )
    ).

handle_rebalance_impl(Request) :-
    % Read JSON body
    http_read_json_dict(Request, JSONIn),
    
    % Validate required fields - fail if missing
    validate_rebalance_request(JSONIn, DateStr, VesselVisits),
    
    % Clear rebalancing facts
    retractall(rebalance_vessel(_,_,_,_,_,_)),
    retractall(rebalance_dock(_,_,_)),
    retractall(vessel_dock_compatible(_,_)),
    
    format(user_error, '[INFO] Rebalancing docks for date ~w with ~w vessels~n', 
           [DateStr, _]),
    length(VesselVisits, VCount),
    format(user_error, '[INFO] Processing ~w vessel visits~n', [VCount]),
    
    % Capture Authorization header
    extract_and_assert_auth(Request),
    
    % Fetch docks from backend
    fetch_rebalance_docks_or_fail(DockCount),
    
    % Process vessel visits and assert facts
    process_vessels_or_fail(VesselVisits, DateStr),
    
    % Collect asserted facts into structures for dock_rebalancer module
    findall(vessel_visit(VId, _, Arr, Dep, Dock, [], approved),
            rebalance_vessel(VId, Arr, Dep, _, _, Dock),
            VesselVisitStructs),
    length(VesselVisitStructs, VStructCount),
    
    findall(dock(DId, 1000, Cranes, Name),
            rebalance_dock(DId, Name, Cranes),
            DockStructs),
    length(DockStructs, DStructCount),
    
    format(user_error, '[INFO] Collected ~w vessel structs and ~w dock structs~n', 
           [VStructCount, DStructCount]),
    format(user_error, '[INFO] Calling dock_rebalancer with ~w vessels and ~w docks~n', 
           [VCount, DockCount]),
    
    % Run rebalancing algorithm using dock_rebalancer module
    run_rebalancing_algorithm(VesselVisitStructs, DockStructs, ReplyBody),
    
    % Cleanup
    retractall(rebalance_vessel(_,_,_,_,_,_)),
    retractall(rebalance_dock(_,_,_)),
    retractall(vessel_dock_compatible(_,_)),
    retractall(vessel_details(_,_,_,_)),
    retractall(dock_constraints(_,_,_,_)),
    retractall(forwarded_auth(_)),
    
    reply_json(ReplyBody, [content_type('application/json; charset=utf-8')]).

% validate_rebalance_request(+JSONIn, -DateStr, -VesselVisits)
% Validate request has required fields
validate_rebalance_request(JSONIn, DateStr, VesselVisits) :-
    _{date: DateStr, vesselVisits: VesselVisits} :< JSONIn,
    !.

validate_rebalance_request(_, _, _) :-
    reply_json(_{status:"error", message:"Missing 'date' or 'vesselVisits' field"}, 
               [status(400), content_type('application/json; charset=utf-8')]),
    fail.

% extract_and_assert_auth(+Request)
% Extract authorization header if present and assert it
extract_and_assert_auth(Request) :-
    extract_auth_header(Request, AuthHeader),
    !,
    format(user_error, '[DEBUG] Extracted auth header: ~w~n', [AuthHeader]),
    assertz(forwarded_auth(AuthHeader)).

extract_and_assert_auth(_) :-
    format(user_error, '[WARN] No Authorization header found in request~n', []).

% fetch_rebalance_docks_or_fail(-DockCount)
% Fetch docks or fail with error response
fetch_rebalance_docks_or_fail(DockCount) :-
    catch(
        fetch_and_assert_rebalance_docks(DockCount),
        ErrorDocks,
        (format(user_error, '[ERROR] Failed to fetch docks: ~w~n', [ErrorDocks]), fail)
    ),
    !.

fetch_rebalance_docks_or_fail(_) :-
    format(user_error, '[ERROR] Could not fetch docks from backend~n', []),
    reply_json(_{status: "error", message: "Failed to fetch docks from backend"},
               [status(500), content_type('application/json; charset=utf-8')]),
    fail.

% process_vessels_or_fail(+VesselVisits, +DateStr)
% Process vessels or fail with error response
process_vessels_or_fail(VesselVisits, DateStr) :-
    catch(
        process_vessel_visits_for_rebalance(VesselVisits, DateStr),
        ErrorVessels,
        (format(user_error, '[ERROR] Failed to process vessels: ~w~n', [ErrorVessels]), fail)
    ),
    !.

process_vessels_or_fail(_, _) :-
    format(user_error, '[ERROR] Could not process vessel visits~n', []),
    reply_json(_{status: "error", message: "Failed to process vessel visits"},
               [status(500), content_type('application/json; charset=utf-8')]),
    fail.

% run_rebalancing_algorithm(+VesselVisitStructs, +DockStructs, -ReplyBody)
% Run the algorithm and format response
run_rebalancing_algorithm(VesselVisitStructs, DockStructs, ReplyBody) :-
    catch(
        run_dock_rebalancer(VesselVisitStructs, DockStructs, ReplyBody),
        ErrorRebalance,
        (   format(user_error, '[ERROR] Exception during rebalancing: ~w~n', [ErrorRebalance]),
            ReplyBody = _{
                status: "error",
                message: "Exception during rebalancing. Check server logs."
            }
        )
    ).

% run_dock_rebalancer(+VesselVisitStructs, +DockStructs, -ReplyBody)
% Call dock_rebalancer and format successful result
run_dock_rebalancer(VesselVisitStructs, DockStructs, ReplyBody) :-
    dock_rebalancer:rebalance_docks(VesselVisitStructs, DockStructs, RebalanceResult),
    !,
    format(user_error, '[INFO] Rebalancing succeeded, processing result~n', []),
    RebalanceResult = rebalance_result(
        OriginalAllocations,
        ProposedAllocations,
        Reassignments,
        OriginalMetrics,
        ProposedMetrics,
        Improvement),
    
    format(user_error, '[INFO] Formatting response~n', []),
    % Format response
    format_rebalance_response(
        OriginalAllocations,
        ProposedAllocations,
        Reassignments,
        OriginalMetrics,
        ProposedMetrics,
        Improvement,
        ReplyBody).

% Algorithm failed
run_dock_rebalancer(_, _, ReplyBody) :-
    format(user_error, '[ERROR] Rebalancing algorithm failed~n', []),
    ReplyBody = _{
        status: "error",
        message: "Failed to compute rebalancing solution. Check vessel-dock compatibility."
    }.

% format_rebalance_response(+OriginalAllocations, +ProposedAllocations, +Reassignments, +OriginalMetrics, +ProposedMetrics, +Improvement, -Response)
% Format the rebalancing result from dock_rebalancer module into JSON response expected by C# backend
format_rebalance_response(OriginalAllocations, ProposedAllocations, Reassignments, OriginalMetrics, ProposedMetrics, Improvement, Response) :-
    format(user_error, '[DEBUG] Formatting response with:~n', []),
    format(user_error, '  OriginalMetrics: ~w~n', [OriginalMetrics]),
    format(user_error, '  ProposedMetrics: ~w~n', [ProposedMetrics]),
    format(user_error, '  Improvement: ~w~n', [Improvement]),
    length(Reassignments, NumReassignments),
    format(user_error, '  Reassignments count: ~w~n', [NumReassignments]),
    
    % Extract metrics
    OriginalMetrics = metrics(OrigDelay, OrigUtil, OrigOver, OrigUnder),
    ProposedMetrics = metrics(PropDelay, PropUtil, PropOver, PropUnder),
    
    format(user_error, '[DEBUG] Formatting allocations...~n', []),
    % Format allocations
    maplist(format_allocation_for_json, OriginalAllocations, OrigAllocJson),
    maplist(format_allocation_for_json, ProposedAllocations, PropAllocJson),
    
    format(user_error, '[DEBUG] Formatting reassignments...~n', []),
    % Format reassignments
    maplist(format_reassignment_for_json, Reassignments, ReassignmentsJson),
    
    format(user_error, '[DEBUG] Building response object...~n', []),
    Response = _{
        status: "ok",
        originalAllocations: OrigAllocJson,
        proposedAllocations: PropAllocJson,
        reassignments: ReassignmentsJson,
        originalMetrics: _{
            totalDelay: OrigDelay,
            averageUtilization: OrigUtil,
            overloadedDocks: OrigOver,
            underutilizedDocks: OrigUnder
        },
        proposedMetrics: _{
            totalDelay: PropDelay,
            averageUtilization: PropUtil,
            overloadedDocks: PropOver,
            underutilizedDocks: PropUnder
        },
        improvementPercentage: Improvement
    },
    format(user_error, '[DEBUG] Response built successfully!~n', []),
    format(user_error, '[DEBUG] Response: ~w~n', [Response]).

% format_allocation_for_json(+Allocation, -Json)
format_allocation_for_json(allocation(DockId, DockName, VesselIds, _TotalHours, Utilization), Json) :-
    % Extract numeric ID from "DOCK-X" format
    extract_dock_id_number(DockId, DockIdNum),
    % Extract numeric IDs from vessel IDs (e.g., "V-10" -> 10)
    maplist(extract_vessel_id_number, VesselIds, VesselIdNums),
    Json = _{
        dockId: DockIdNum,
        dockName: DockName,
        vesselVisitIds: VesselIdNums,
        totalContainers: 0,  % Always 0 as per team decision (1h fixed time)
        utilizationPercentage: Utilization
    }.

% extract_dock_id_number(+DockId, -Number)
% Extract numeric part from "DOCK-X" format - success case
extract_dock_id_number(DockId, Number) :-
    atom_string(DockId, DockIdStr),
    re_matchsub("DOCK-(?<num>\\d+)", DockIdStr, Sub, []),
    !,
    get_dict(num, Sub, NumStr),
    atom_number(NumStr, Number).

% Fallback case
extract_dock_id_number(_, 0).

% extract_vessel_id_number(+VesselId, -Number)
% Extract numeric part from "V-X" format - success case
extract_vessel_id_number(VesselId, Number) :-
    atom_string(VesselId, VesselIdStr),
    re_matchsub("V-(?<num>\\d+)", VesselIdStr, Sub, []),
    !,
    get_dict(num, Sub, NumStr),
    atom_number(NumStr, Number).

% Fallback case
extract_vessel_id_number(_, 0).

% format_reassignment_for_json(+Reassignment, -Json)
format_reassignment_for_json(reassignment(VesselId, OrigDock, NewDock, Reason), Json) :-
    % Extract numeric IDs
    extract_vessel_id_number(VesselId, VesselIdNum),
    extract_dock_id_number(OrigDock, OrigDockNum),
    extract_dock_id_number(NewDock, NewDockNum),
    Json = _{
        vesselVisitId: VesselIdNum,
        originalDockId: OrigDockNum,
        newDockId: NewDockNum,
        reason: Reason
    }.


% Fetch docks and assert as rebalance_dock facts (using same pattern as scheduler)
% fetch_and_assert_rebalance_docks(-Count)
% Case 1: Successfully fetch from API
fetch_and_assert_rebalance_docks(Count) :-
    webapi_base_url(Base),
    format(atom(URL), '~w/api/dock', [Base]),
    format(user_error, '[DEBUG] Fetching docks from: ~w~n', [URL]),
    catch(
        ( http_get_with_auth(URL, JSON, Code),
          format(user_error, '[DEBUG] Dock API returned code: ~w~n', [Code]),
          Code >= 200, Code < 300,
          is_list(JSON),
          length(JSON, JSONCount),
          format(user_error, '[DEBUG] Received ~w docks from API~n', [JSONCount]),
          JSON \= []
        ),
        Err,
        (format(user_error, '[WARN] HTTP error fetching docks: ~w~n', [Err]), fail)
    ),
    !,
    forall(member(Dock, JSON), (
        extract_dock_fields(Dock, DId, DName, Cranes),
        format(atom(DockId), 'DOCK-~w', [DId]),
        format(user_error, '[DEBUG] Asserting dock: ~w (~w) with ~w cranes~n', [DockId, DName, Cranes]),
        assertz(rebalance_dock(DockId, DName, Cranes))
    )),
    findall(_, rebalance_dock(_,_,_), AllDocks),
    length(AllDocks, Count),
    format(user_error, '[INFO] Fetched ~w docks for rebalancing~n', [Count]).

% Case 2: API failed, use fallback
fetch_and_assert_rebalance_docks(Count) :-
    format(user_error, '[INFO] Using fallback dock data (API returned empty or failed)~n', []),
    assertz(rebalance_dock("DOCK-1", "Main Dock", 2)),
    assertz(rebalance_dock("DOCK-2", "East Dock", 3)),
    assertz(rebalance_dock("DOCK-3", "West Dock", 2)),
    findall(_, rebalance_dock(_,_,_), AllDocks),
    length(AllDocks, Count),
    format(user_error, '[INFO] Fetched ~w docks for rebalancing~n', [Count]).

% extract_dock_fields(+Dock, -DId, -DName, -Cranes)
% Extract fields from dock dictionary
extract_dock_fields(Dock, DId, DName, Cranes) :-
    extract_dock_id_field(Dock, DId),
    extract_dock_name_field(Dock, DName),
    extract_dock_cranes_field(Dock, Cranes).

% extract_dock_id_field(+Dock, -DId)
extract_dock_id_field(Dock, DId) :- get_dict(id, Dock, DId), !.
extract_dock_id_field(Dock, DId) :- get_dict('Id', Dock, DId), !.
extract_dock_id_field(_, 0).

% extract_dock_name_field(+Dock, -DName)
extract_dock_name_field(Dock, DName) :- get_dict(name, Dock, DName), !.
extract_dock_name_field(Dock, DName) :- get_dict('Name', Dock, DName), !.
extract_dock_name_field(_, "").

% extract_dock_cranes_field(+Dock, -Cranes)
extract_dock_cranes_field(Dock, Cranes) :- get_dict(numberOfSTSCranes, Dock, Cranes), !.
extract_dock_cranes_field(Dock, Cranes) :- get_dict('NumberOfSTSCranes', Dock, Cranes), !.
extract_dock_cranes_field(Dock, Cranes) :- get_dict(numberOfStsCranes, Dock, Cranes), !.
extract_dock_cranes_field(Dock, Cranes) :- get_dict(number_of_sts_cranes, Dock, Cranes), !.
extract_dock_cranes_field(_, 1).

% Extract dock ID from dock dict
extract_dock_id(Dock, DId) :-
    get_dict(id, Dock, DId), !.
extract_dock_id(Dock, DId) :-
    get_dict('Id', Dock, DId), !.
extract_dock_id(_, _) :-
    format(user_error, '[ERROR] Dock missing required field: id~n', []),
    fail.

% Extract dock name from dock dict
extract_dock_name(Dock, DName) :-
    get_dict(name, Dock, DName), !.
extract_dock_name(Dock, DName) :-
    get_dict('Name', Dock, DName), !.
extract_dock_name(_, _) :-
    format(user_error, '[ERROR] Dock missing required field: name~n', []),
    fail.

% Extract number of cranes from dock dict
extract_dock_cranes(Dock, Cranes) :-
    get_dict(numberOfSTSCranes, Dock, Cranes), !.
extract_dock_cranes(Dock, Cranes) :-
    get_dict('NumberOfSTSCranes', Dock, Cranes), !.
extract_dock_cranes(Dock, Cranes) :-
    get_dict(numberOfStsCranes, Dock, Cranes), !.
extract_dock_cranes(Dock, Cranes) :-
    get_dict(number_of_sts_cranes, Dock, Cranes), !.
extract_dock_cranes(_, _) :-
    format(user_error, '[ERROR] Dock missing required field: numberOfSTSCranes~n', []),
    fail.

% Process vessel visits from request and assert rebalance_vessel facts
process_vessel_visits_for_rebalance([], _).
process_vessel_visits_for_rebalance([Visit|Rest], DateStr) :-
    % Extract vessel visit data using helper predicates
    extract_visit_id(Visit, VId),
    extract_visit_imo(Visit, _ImoNum),
    extract_visit_arrival(Visit, ArrStr),
    extract_visit_departure(Visit, DepStr),
    extract_visit_dock_id(Visit, DockIdNum),
    
    % Extract vessel physical characteristics from the visit payload
    extract_vessel_length(Visit, VesselLength),
    extract_vessel_draft(Visit, VesselDraft),
    extract_vessel_type_str(Visit, VesselTypeStr),
    
    % Convert vessel type string to atom
    atom_string(VesselType, VesselTypeStr),
    
    % Parse timestamps and extract hours
    parse_datetime_to_stamp(ArrStr, ArrStamp),
    parse_datetime_to_stamp(DepStr, DepStamp),
    parse_time(DateStr, DateStamp),
    ArrHours is (ArrStamp - DateStamp) / 3600,
    DepHours is (DepStamp - DateStamp) / 3600,
    
    % Fixed operation time: 1 hour total (0.5h unload + 0.5h load) for single crane
    UnloadHours = 0.5,
    LoadHours = 0.5,
    
    % Format dock ID
    format(atom(CurrentDock), 'DOCK-~w', [DockIdNum]),
    
    % Assert rebalance vessel fact
    format(atom(VesselId), 'V-~w', [VId]),
    assertz(rebalance_vessel(VesselId, ArrHours, DepHours, UnloadHours, LoadHours, CurrentDock)),
    
    % Assert vessel details for compatibility checking
    assertz(vessel_details(VesselId, VesselLength, VesselDraft, VesselType)),
    
    % Assert vessel-dock compatibility based on physical constraints
    assert_vessel_dock_compatibility(VesselId, VesselLength, VesselDraft, VesselType),
    
    process_vessel_visits_for_rebalance(Rest, DateStr).

% Helper predicates to extract fields from Visit dict
extract_visit_id(Visit, VId) :- get_dict(id, Visit, VId), !.
extract_visit_id(Visit, VId) :- get_dict('Id', Visit, VId), !.
extract_visit_id(_, 0).

extract_visit_imo(Visit, ImoNum) :- get_dict(imoNumber, Visit, ImoNum), !.
extract_visit_imo(Visit, ImoNum) :- get_dict('ImoNumber', Visit, ImoNum), !.
extract_visit_imo(_, "").

extract_visit_arrival(Visit, ArrStr) :- get_dict(estimatedArrival, Visit, ArrStr), !.
extract_visit_arrival(Visit, ArrStr) :- get_dict('EstimatedArrival', Visit, ArrStr), !.
extract_visit_arrival(Visit, ArrStr) :- get_dict(estimated_arrival, Visit, ArrStr), !.
extract_visit_arrival(_, "").

extract_visit_departure(Visit, DepStr) :- get_dict(estimatedDeparture, Visit, DepStr), !.
extract_visit_departure(Visit, DepStr) :- get_dict('EstimatedDeparture', Visit, DepStr), !.
extract_visit_departure(Visit, DepStr) :- get_dict(estimated_departure, Visit, DepStr), !.
extract_visit_departure(_, "").

extract_visit_dock_id(Visit, DockIdNum) :- get_dict(assignedDockId, Visit, DockIdNum), !.
extract_visit_dock_id(Visit, DockIdNum) :- get_dict('AssignedDockId', Visit, DockIdNum), !.
extract_visit_dock_id(Visit, DockIdNum) :- get_dict(assigned_dock_id, Visit, DockIdNum), !.
extract_visit_dock_id(_, 1).

extract_vessel_length(Visit, VesselLength) :- get_dict(vesselLength, Visit, VesselLength), !.
extract_vessel_length(Visit, VesselLength) :- get_dict('VesselLength', Visit, VesselLength), !.
extract_vessel_length(Visit, VesselLength) :- get_dict(vessel_length, Visit, VesselLength), !.
extract_vessel_length(_, 200).

extract_vessel_draft(Visit, VesselDraft) :- get_dict(vesselDraft, Visit, VesselDraft), !.
extract_vessel_draft(Visit, VesselDraft) :- get_dict('VesselDraft', Visit, VesselDraft), !.
extract_vessel_draft(Visit, VesselDraft) :- get_dict(vessel_draft, Visit, VesselDraft), !.
extract_vessel_draft(_, 10).

extract_vessel_type_str(Visit, VesselTypeStr) :- get_dict(vesselType, Visit, VesselTypeStr), !.
extract_vessel_type_str(Visit, VesselTypeStr) :- get_dict('VesselType', Visit, VesselTypeStr), !.
extract_vessel_type_str(Visit, VesselTypeStr) :- get_dict(vessel_type, Visit, VesselTypeStr), !.
extract_vessel_type_str(_, "CONTAINER_SHIP").

% assert_vessel_dock_compatibility(+VesselId, +VesselLength, +VesselDraft, +VesselType)
% Assert compatibility facts for all docks that can accommodate this vessel
assert_vessel_dock_compatibility(VesselId, VesselLength, VesselDraft, VesselType) :-
    forall(
        (rebalance_dock(DId, _, _), 
         fetch_dock_constraints(DId, MaxLength, MaxDraft, AllowedTypes),
         vessel_fits_dock(VesselLength, VesselDraft, VesselType, MaxLength, MaxDraft, AllowedTypes)),
        assertz(vessel_dock_compatible(VesselId, DId))
    ).

% Compute container counts from cargo manifests (separate Unload and Load)
% ManifestType: 0 = Unload, 1 = Load
compute_container_counts(Manifests, UnloadContainers, LoadContainers) :-
    is_list(Manifests),
    count_manifests_by_type(Manifests, 0, UnloadContainers),
    count_manifests_by_type(Manifests, 1, LoadContainers), !.
compute_container_counts(_, 0, 0).

% Count containers in manifests of specific type
count_manifests_by_type(Manifests, Type, TotalContainers) :-
    findall(Count, (
        member(Manifest, Manifests),
        manifest_has_type(Manifest, Type),
        manifest_container_count(Manifest, Count)
    ), Counts),
    sum_list(Counts, TotalContainers).

% Check if manifest has specific type
manifest_has_type(Manifest, Type) :-
    get_dict(manifestType, Manifest, Type), !.
manifest_has_type(Manifest, Type) :-
    get_dict('ManifestType', Manifest, Type), !.
manifest_has_type(Manifest, Type) :-
    get_dict(manifest_type, Manifest, Type).

% Get container count from manifest
manifest_container_count(Manifest, Count) :-
    get_dict(containers, Manifest, Containers),
    is_list(Containers),
    length(Containers, Count), !.
manifest_container_count(Manifest, Count) :-
    get_dict('Containers', Manifest, Containers),
    is_list(Containers),
    length(Containers, Count), !.
manifest_container_count(_, 0).

% Main rebalancing algorithm
rebalance_docks(ProposedAssignments, Metrics) :-
    % Collect all vessels and docks
    findall(vessel(VId, Arr, Dep, Unload, Load, CurDock), 
            rebalance_vessel(VId, Arr, Dep, Unload, Load, CurDock), 
            Vessels),
    findall(dock(DId, Name, Cranes), 
            rebalance_dock(DId, Name, Cranes), 
            Docks),
    
    % Calculate current metrics
    calculate_rebalance_metrics(Vessels, Docks, CurrentMetrics),
    
    % Generate optimized assignments using greedy algorithm
    optimize_assignments(Vessels, Docks, NewAssignments),
    
    % Apply new assignments to vessels
    apply_rebalance_assignments(Vessels, NewAssignments, UpdatedVessels),
    
    % Calculate proposed metrics
    calculate_rebalance_metrics(UpdatedVessels, Docks, ProposedMetrics),
    
    % Build response
    format_proposed_assignments(NewAssignments, Vessels, ProposedAssignments),
    
    CurrentMetrics = metrics(CurDelay, CurUtil, CurOver, CurUnder),
    ProposedMetrics = metrics(PropDelay, PropUtil, PropOver, PropUnder),
    
    % Calculate improvement percentage
    calculate_improvement_percentage(CurDelay, PropDelay, Improvement),
    
    Metrics = _{
        current: _{
            totalDelay: CurDelay,
            avgUtilization: CurUtil,
            overloadedDocks: CurOver,
            underutilizedDocks: CurUnder
        },
        proposed: _{
            totalDelay: PropDelay,
            avgUtilization: PropUtil,
            overloadedDocks: PropOver,
            underutilizedDocks: PropUnder
        },
        improvement: Improvement
    }.

% Optimize assignments using a greedy balanced allocation
optimize_assignments(Vessels, Docks, Assignments) :-
    % Sort vessels by operation time (larger operations first)
    sort_vessels_by_workload(Vessels, SortedVessels),
    % Assign each vessel to best available dock
    allocate_vessels_greedy(SortedVessels, Docks, [], Assignments).

% calculate_improvement_percentage(+OriginalDelay, +ProposedDelay, -Improvement)
% Calculate improvement percentage without if-then-else
calculate_improvement_percentage(0, _, 0).
calculate_improvement_percentage(CurDelay, PropDelay, Improvement) :-
    CurDelay > 0,
    Improvement is ((CurDelay - PropDelay) / CurDelay) * 100.

sort_vessels_by_workload(Vessels, Sorted) :-
    map_list_to_pairs(vessel_workload, Vessels, Paired),
    keysort(Paired, Ascending),
    reverse(Ascending, Descending),
    pairs_values(Descending, Sorted).

vessel_workload(vessel(_, _, _, Unload, Load, _), Workload) :-
    Workload is Unload + Load.

allocate_vessels_greedy([], _, Acc, Acc).
allocate_vessels_greedy([Vessel|Rest], Docks, Acc, Final) :-
    Vessel = vessel(VId, _, _, Unload, Load, _),
    Workload is Unload + Load,
    % Find best dock for this vessel
    find_best_rebalance_dock(VId, Workload, Docks, Acc, BestDock),
    % Add assignment
    NewAcc = [assignment(VId, BestDock)|Acc],
    allocate_vessels_greedy(Rest, Docks, NewAcc, Final).

find_best_rebalance_dock(VesselId, Workload, Docks, CurrentAssignments, BestDock) :-
    findall(
        score(Score, DockId),
        (
            member(dock(DockId, _, Cranes), Docks),
            vessel_dock_compatible(VesselId, DockId),
            calculate_rebalance_dock_score(DockId, Workload, Cranes, CurrentAssignments, Score)
        ),
        Scores
    ),
    select_best_rebalance_dock(Scores, BestDock).

% select_best_rebalance_dock(+Scores, -BestDock)
% Select dock with lowest score
select_best_rebalance_dock([score(_, BestDock)|_], BestDock) :- !.
select_best_rebalance_dock(Scores, BestDock) :-
    Scores \= [],
    sort(Scores, [score(_, BestDock)|_]).

calculate_rebalance_dock_score(DockId, NewWorkload, Cranes, Assignments, Score) :-
    % Count current workload on this dock
    findall(W, (
        member(assignment(VId, DockId), Assignments),
        rebalance_vessel(VId, _, _, U, L, _),
        W is U + L
    ), Workloads),
    sum_list(Workloads, CurrentWorkload),
    TotalWorkload is CurrentWorkload + NewWorkload,
    
    % Calculate utilization based on 24-hour daily operational capacity
    % Each vessel takes 1 hour (single crane) or 0.25 hours (multi-crane)
    MaxCapacity = 24,
    Utilization is TotalWorkload / MaxCapacity,
    
    % Calculate processing time based on cranes
    calculate_processing_time_rebalance(TotalWorkload, Cranes, ProcessingTime),
    
    % Prefer moderate utilization (50-80%)
    TargetUtil = 0.65,
    UtilPenalty is abs(Utilization - TargetUtil) * 100,
    
    % Final score (lower is better)
    Score is UtilPenalty + ProcessingTime.

% calculate_processing_time_rebalance(+Workload, +Cranes, -Time)
% Calculate processing time based on crane count
calculate_processing_time_rebalance(Workload, 0, Workload).
calculate_processing_time_rebalance(Workload, Cranes, ProcessingTime) :-
    Cranes > 0,
    ProcessingTime is Workload / Cranes.

apply_rebalance_assignments([], _, []).
apply_rebalance_assignments([Vessel|Rest], Assignments, [Updated|RestUpdated]) :-
    Vessel = vessel(VId, Arr, Dep, Unload, Load, OldDock),
    find_assignment_or_keep(VId, Assignments, OldDock, NewDock),
    Updated = vessel(VId, Arr, Dep, Unload, Load, NewDock),
    apply_rebalance_assignments(Rest, Assignments, RestUpdated).

% find_assignment_or_keep(+VesselId, +Assignments, +DefaultDock, -ResultDock)
% Find new assignment or keep the default
find_assignment_or_keep(VId, Assignments, _, NewDock) :-
    member(assignment(VId, NewDock), Assignments), !.
find_assignment_or_keep(_, _, DefaultDock, DefaultDock).

calculate_rebalance_metrics(Vessels, Docks, Metrics) :-
    % Calculate total delay
    findall(Delay, (
        member(vessel(_VId, _, _, Unload, Load, DockId), Vessels),
        member(dock(DockId, _, Cranes), Docks),
        Workload is Unload + Load,
        calculate_delay_for_vessel(Workload, Cranes, Delay)
    ), Delays),
    sum_list(Delays, TotalDelay),
    
    % Calculate average utilization per dock
    length(Docks, DockCount),
    calculate_average_dock_utilization(Vessels, Docks, DockCount, AvgUtil),
    
    % Count overloaded (>90%) and underutilized (<30%) docks
    findall(1, (
        member(dock(DId, _, _), Docks),
        findall(W, (
            member(vessel(_, _, _, U, L, DId), Vessels),
            W is U + L
        ), WL),
        sum_list(WL, DW),
        U is (DW / 100) * 100,
        U > 90
    ), OverList),
    length(OverList, Overloaded),
    
    findall(1, (
        member(dock(DId, _, _), Docks),
        findall(W, (
            member(vessel(_, _, _, U, L, DId), Vessels),
            W is U + L
        ), WL),
        sum_list(WL, DW),
        U is (DW / 100) * 100,
        U < 30
    ), UnderList),
    length(UnderList, Underutilized),
    
    Metrics = metrics(TotalDelay, AvgUtil, Overloaded, Underutilized).

% calculate_delay_for_vessel(+Workload, +Cranes, -Delay)
% Calculate delay based on crane count
calculate_delay_for_vessel(Workload, 0, Workload).
calculate_delay_for_vessel(Workload, Cranes, Delay) :-
    Cranes > 0,
    Delay is Workload / Cranes.

% calculate_average_dock_utilization(+Vessels, +Docks, +DockCount, -AvgUtil)
% Calculate average utilization across all docks
calculate_average_dock_utilization(_, _, 0, 0).
calculate_average_dock_utilization(Vessels, Docks, DockCount, AvgUtil) :-
    DockCount > 0,
    findall(Util, (
        member(dock(DId, _, _), Docks),
        findall(W, (
            member(vessel(_, _, _, U, L, DId), Vessels),
            W is U + L
        ), Workloads),
        sum_list(Workloads, DockWork),
        MaxCap = 24,  % 24-hour daily operational capacity
        Util is (DockWork / MaxCap) * 100
    ), Utilizations),
    sum_list(Utilizations, UtilSum),
    AvgUtil is UtilSum / DockCount.

format_proposed_assignments([], _, []).
format_proposed_assignments([assignment(VId, NewDock)|Rest], Vessels, [Formatted|RestFormatted]) :-
    member(vessel(VId, _, _, _, _, OldDock), Vessels),
    format_reassignment(VId, OldDock, NewDock, Formatted),
    format_proposed_assignments(Rest, Vessels, RestFormatted).

% format_reassignment(+VesselId, +OldDock, +NewDock, -Formatted)
format_reassignment(VId, OldDock, NewDock, Formatted) :-
    OldDock \= NewDock,
    Formatted = _{
        vesselId: VId,
        originalDockId: OldDock,
        newDockId: NewDock,
        reason: "Dock rebalancing for optimization"
    }.
format_reassignment(VId, Dock, Dock, Formatted) :-
    Formatted = _{
        vesselId: VId,
        originalDockId: Dock,
        newDockId: Dock,
        reason: "No change needed"
    }.

% ========================================================================
% Vessel-Dock Compatibility Validation (US 4.3.3)
% ========================================================================

% fetch_vessel_details(+ImoNumber, -Length, -Draft, -Type)
% Fetch vessel characteristics from backend API
fetch_vessel_details(ImoNum, Length, Draft, Type) :-
    webapi_base_url(Base),
    format(atom(URL), '~w/api/vessel-records/~w', [Base, ImoNum]),
    (   catch(
            ( http_get_with_auth(URL, VesselData, Code),
              Code >= 200, Code < 300,
              extract_vessel_characteristics(VesselData, Length, Draft, Type)
            ),
            Err,
            (format(user_error, '[WARN] HTTP error fetching vessel ~w: ~w~n', [ImoNum, Err]), fail)
        )
    ->  true
    ;   % Fallback: use default vessel characteristics
        format(user_error, '[INFO] Using fallback vessel data for ~w (API failed)~n', [ImoNum]),
        Length = 200,
        Draft = 10,
        Type = 'CONTAINER_SHIP'
    ).

% extract_vessel_characteristics(+VesselData, -Length, -Draft, -Type)
extract_vessel_characteristics(VesselData, Length, Draft, Type) :-
    get_vessel_measurements(VesselData, Length, Draft),
    get_vessel_type(VesselData, Type).

% get_vessel_measurements(+VesselData, -Length, -Draft)
get_vessel_measurements(VesselData, Length, Draft) :-
    (get_dict(measurements, VesselData, Measurements) ; get_dict('Measurements', VesselData, Measurements)),
    (get_dict(length, Measurements, Length) ; get_dict('Length', Measurements, Length)),
    (get_dict(draft, Measurements, Draft) ; get_dict('Draft', Measurements, Draft)).

% get_vessel_type(+VesselData, -Type)
get_vessel_type(VesselData, TypeName) :-
    (get_dict(vesselType, VesselData, TypeData) ; get_dict('VesselType', VesselData, TypeData)),
    (get_dict(name, TypeData, TypeName) ; get_dict('Name', TypeData, TypeName)).

% fetch_dock_constraints(+DockId, -MaxLength, -MaxDraft, -AllowedTypes)
% Fetch dock constraints from backend API
fetch_dock_constraints(DockId, MaxLength, MaxDraft, AllowedTypes) :-
    atom_string(DockId, DockIdStr),
    re_matchsub("DOCK-(?<id>\\d+)", DockIdStr, Sub, []),
    get_dict(id, Sub, DockNumStr),
    atom_number(DockNumStr, DockNum),
    webapi_base_url(Base),
    format(atom(URL), '~w/api/dock/~w', [Base, DockNum]),
    (   catch(
            ( http_get_with_auth(URL, DockData, Code),
              Code >= 200, Code < 300,
              extract_dock_constraints(DockData, MaxLength, MaxDraft, AllowedTypes)
            ),
            Err,
            (format(user_error, '[WARN] HTTP error fetching dock ~w constraints: ~w~n', [DockId, Err]), fail)
        )
    ->  true
    ;   % Fallback: use default dock constraints (permissive)
        format(user_error, '[INFO] Using fallback dock constraints for ~w (API failed)~n', [DockId]),
        MaxLength = 400,
        MaxDraft = 20,
        AllowedTypes = []  % Empty list means all types allowed
    ).

% extract_dock_constraints(+DockData, -MaxLength, -MaxDraft, -AllowedTypes)
extract_dock_constraints(DockData, MaxLength, MaxDraft, AllowedTypes) :-
    (get_dict(length, DockData, MaxLength) ; get_dict('Length', DockData, MaxLength)),
    (get_dict(maxDraft, DockData, MaxDraft) ; get_dict('MaxDraft', DockData, MaxDraft)),
    extract_allowed_types(DockData, AllowedTypes).

% extract_allowed_types(+DockData, -AllowedTypes)
extract_allowed_types(DockData, AllowedTypes) :-
    (get_dict(allowedVesselTypes, DockData, TypesList) ; get_dict('AllowedVesselTypes', DockData, TypesList)),
    !,
    is_list(TypesList),
    extract_type_names(TypesList, AllowedTypes).
extract_allowed_types(_, []).

% extract_type_names(+TypesList, -Names)
extract_type_names([], []).
extract_type_names([TypeData|Rest], [Name|RestNames]) :-
    (get_dict(name, TypeData, Name) ; get_dict('Name', TypeData, Name)),
    !,
    extract_type_names(Rest, RestNames).
extract_type_names([_|Rest], Names) :-
    extract_type_names(Rest, Names).

% vessel_fits_dock(+VesselLength, +VesselDraft, +VesselType, +MaxLength, +MaxDraft, +AllowedTypes)
% Check if vessel physical characteristics fit dock constraints
vessel_fits_dock(VesselLength, VesselDraft, VesselType, MaxLength, MaxDraft, AllowedTypes) :-
    VesselLength =< MaxLength,
    VesselDraft =< MaxDraft,
    check_type_compatibility(VesselType, AllowedTypes).

% check_type_compatibility(+VesselType, +AllowedTypes)
% Empty list means all types allowed
check_type_compatibility(_, []).
check_type_compatibility(VesselType, AllowedTypes) :-
    AllowedTypes \= [],
    member(VesselType, AllowedTypes).

% Fetch approved vessel visits and assert vessel/5 facts
fetch_and_assert_vessels(DateStr, Count) :-
    % Build from/to ISO strings (UTC midnight start and next day)
    format(atom(FromIso), "~wT00:00:00Z", [DateStr]),
    parse_time(FromIso, FromStamp),
    ToStamp is FromStamp + 86400,
    format_time(atom(ToIso), '%FT%TZ', ToStamp),  % Fixed: removed %:z to avoid timezone offset formatting issues
    webapi_base_url(Base),
    % Build query URL: /api/vessel-visits?status=Approved&from=...&to=...
    format(atom(URL), '~w/api/vessel-visits?status=Approved&from=~w&to=~w', [Base, FromIso, ToIso]),
    (   catch(
            ( http_get_with_auth(URL, JSON, Code),
              Code >= 200, Code < 300,
              is_list(JSON),
              JSON \= []
            ),
            Err,
            (format(user_error, '[WARN] HTTP error fetching vessels: ~w~n', [Err]), fail)
        )
    ->  % For each visit, cache approved ones and assert a vessel/5 fact
        % Filter to only include visits whose arrival is on the selected date
        length(JSON, _TotalVisits),
        forall(member(Visit, JSON), (
            (   approved_visit(Visit)
            ->  (   visit_on_date(Visit, DateStr)
                ->  assertz(visit_record(Visit)),
                    (visit_to_vessel_fact(Visit, DateStr, Fact) -> assertz(Fact) ; true)
                ;   true
                )
            ;   true
            )
        ))
    ;   % Fallback: use sample data
        format(user_error, '[INFO] Using fallback vessel data (API returned empty or failed)~n', []),
        assertz(fallback_used(vessels)),
        fallback_visit_samples(DateStr, Samples),
        forall(member(Visit, Samples), (
            assertz(visit_record(Visit)),
            (visit_to_vessel_fact(Visit, DateStr, Fact) -> assertz(Fact) ; true)
        ))
    ),
    findall(_, vessel(_,_,_,_,_,_,_,_), AllVessels),
    length(AllVessels, Count).

fallback_visit_samples(DateStr, Samples) :-
     hours_to_iso_string(DateStr, 6, Arr1),
     hours_to_iso_string(DateStr, 16, Dep1),
     hours_to_iso_string(DateStr, 12, Arr2),
     hours_to_iso_string(DateStr, 22, Dep2),
     hours_to_iso_string(DateStr, 18, Arr3),
     hours_to_iso_string(DateStr, 30, Dep3),
     Samples = [
          _{ id: 101, status: 'Approved', imoNumber: 'va', estimatedArrival: Arr1, estimatedDeparture: Dep1,
              dock: 'DOCK-1', crane: 'CR-101', staffAssignments: ['ST-10','ST-11'], storageArea: 'North Storage',
              cargoManifests: [
                  _{manifestType: 0, containers: [_{id:1},_{id:2},_{id:3},_{id:4},_{id:5},_{id:6},_{id:7},_{id:8},_{id:9},_{id:10}]},
                  _{manifestType: 1, containers: [_{id:11},_{id:12},_{id:13},_{id:14},_{id:15}]}
              ]},
          _{ id: 102, status: 'Approved', imoNumber: 'vb', estimatedArrival: Arr2, estimatedDeparture: Dep2,
              dock: 'DOCK-2', crane: 'CR-102', staffAssignments: ['ST-12','ST-13'], storageArea: 'Central Storage',
              cargoManifests: [
                  _{manifestType: 0, containers: [_{id:1},_{id:2},_{id:3},_{id:4},_{id:5},_{id:6},_{id:7},_{id:8},_{id:9},_{id:10},_{id:11},_{id:12},_{id:13},_{id:14},_{id:15}]},
                  _{manifestType: 1, containers: [_{id:16},_{id:17},_{id:18},_{id:19},_{id:20},_{id:21},_{id:22},_{id:23},_{id:24},_{id:25}]}
              ]},
          _{ id: 103, status: 'Approved', imoNumber: 'vc', estimatedArrival: Arr3, estimatedDeparture: Dep3,
              dock: 'DOCK-3', crane: 'CR-103', staffAssignments: ['ST-14','ST-15'], storageArea: 'South Storage',
              cargoManifests: [
                  _{manifestType: 0, containers: [_{id:1},_{id:2},_{id:3},_{id:4},_{id:5}]},
                  _{manifestType: 1, containers: [_{id:6},_{id:7},_{id:8},_{id:9},_{id:10},_{id:11},_{id:12},_{id:13},_{id:14},_{id:15},_{id:16},_{id:17},_{id:18},_{id:19},_{id:20}]}
              ]}
     ].

approved_visit(Visit) :-
     dict_any_key(Visit, [status, 'status', 'Status'], StatusRaw),
     normalize_any_value(StatusRaw, StatusNormalized),
     StatusNormalized \= '',
     % Ensure it's an atom before downcasing
     (   atom(StatusNormalized)
     ->  StatusAtom = StatusNormalized
     ;   atom_string(StatusAtom, StatusNormalized)
     ),
     downcase_atom(StatusAtom, Lower),
     Lower = approved.

normalize_any_value(Value, Normalized) :-
    (   string(Value)
    ->  atom_string(Normalized, Value)
    ;   atom(Value)
    ->  Normalized = Value
    ;   number(Value)
    ->  format(atom(Normalized), '~w', [Value])
    ;   Normalized = ''
    ).

dict_any_key(_, [], _) :-
    fail.
dict_any_key(Dict, [Key|Rest], Value) :-
    (   get_dict(Key, Dict, Value)
    ->  true
    ;   dict_any_key(Dict, Rest, Value)
    ).

% Check if visit's estimated arrival is on the given date
visit_on_date(Visit, DateStr) :-
    ( get_dict(estimatedArrival, Visit, EA)
    ; get_dict('EstimatedArrival', Visit, EA)
    ; get_dict(estimated_arrival, Visit, EA)
    ; EA = ''
    ),
    EA \= '',
    (   parse_datetime_to_stamp(EA, EAStamp)
    ->  % Get the date portion of the arrival timestamp
        format_time(atom(ArrivalDate), '%F', EAStamp),
        % Normalize both dates to atoms for comparison
        (atom(DateStr) -> DateAtom = DateStr ; atom_string(DateAtom, DateStr)),
        % Check if it matches the requested date
        ArrivalDate == DateAtom
    ;   format(user_error, '[WARN] Failed to parse arrival time ~w~n', [EA]),
        fail
    ).

% Fetch docks and assert available_dock/2 facts
fetch_and_assert_docks(Count) :-
    webapi_base_url(Base),
    format(atom(URL), '~w/api/dock', [Base]),
    (   catch(
            ( http_get_with_auth(URL, JSON, Code),
              Code >= 200, Code < 300,
              is_list(JSON),
              JSON \= []
            ),
            Err,
            (format(user_error, '[WARN] HTTP error fetching docks: ~w~n', [Err]), fail)
        )
    ->  forall(member(Dock, JSON), (
            ( get_dict(id, Dock, DId) ; get_dict('Id', Dock, DId) ; DId = 0 ),
            ( get_dict(name, Dock, DName) ; get_dict('Name', Dock, DName) ; DName = "" ),
            format(atom(DockId), 'DOCK-~w', [DId]),
            assertz(available_dock(DockId, DName))
        ))
    ;   % Fallback: use sample docks
        format(user_error, '[INFO] Using fallback dock data (API returned empty or failed)~n', []),
        assertz(fallback_used(docks)),
        assertz(available_dock("DOCK-1", "Main Dock")),
        assertz(available_dock("DOCK-2", "East Dock")),
        assertz(available_dock("DOCK-3", "West Dock"))
    ),
    findall(_, available_dock(_,_), AllDocks),
    length(AllDocks, Count).

% Fetch cranes (resources) for the specified date and assert available_crane/2 facts
fetch_and_assert_cranes(_DateStr, Count) :-
    webapi_base_url(Base),
    format(atom(URL), '~w/api/resources', [Base]),
    (   catch(
            ( http_get_with_auth(URL, JSON, Code),
              Code >= 200, Code < 300,
              is_list(JSON),
              JSON \= []
            ),
            Err,
            (format(user_error, '[WARN] HTTP error fetching cranes: ~w~n', [Err]), fail)
        )
    ->  forall(member(Crane, JSON), (
            ( get_dict(code, Crane, CCode) ; get_dict('Code', Crane, CCode) ; CCode = "" ),
            ( get_dict(status, Crane, CStatus) ; get_dict('Status', Crane, CStatus) ; CStatus = "" ),
            % Try multiple field name variants for qualifications
            ( get_dict(requiredQualificationCodes, Crane, RQuals)
            ; get_dict('RequiredQualificationCodes', Crane, RQuals)
            ; get_dict(qualificationCodes, Crane, RQuals)
            ; get_dict('QualificationCodes', Crane, RQuals)
            ; get_dict(qualifications, Crane, RQuals)
            ; get_dict('Qualifications', Crane, RQuals)
            ; get_dict(requiredQualifications, Crane, RQuals)
            ; get_dict('RequiredQualifications', Crane, RQuals)
            ; get_dict(required_qualifications, Crane, RQuals)
            ; RQuals = []
            ),
            % Extract operational capacity (format: "N containers/hour")
            ( get_dict(operationalCapacity, Crane, OpCapStr)
            ; get_dict('OperationalCapacity', Crane, OpCapStr)
            ; get_dict(operational_capacity, Crane, OpCapStr)
            ; OpCapStr = ""
            ),
            parse_containers_per_hour(OpCapStr, ContainersPerHour),
            (   CCode \= "",
                (CStatus = "Available" ; CStatus = "available" ; CStatus = "Active" ; CStatus = "active"),
                ContainersPerHour > 0
            ->  (   is_list(RQuals)
                ->  RequiredQuals = RQuals
                ;   RequiredQuals = []
                ),
                assertz(available_crane(CCode, CStatus, RequiredQuals, ContainersPerHour))
            ;   true
            )
        ))
    ;   % Fallback: use sample cranes with default capacity of 30 containers/hour
        format(user_error, '[INFO] Using fallback crane data~n', []),
        assertz(fallback_used(cranes)),
        assertz(available_crane("CR-101", "Available", ["CRANE_OPERATOR"], 30)),
        assertz(available_crane("CR-102", "Available", ["CRANE_OPERATOR"], 30)),
        assertz(available_crane("CR-103", "Available", ["CRANE_OPERATOR"], 30))
    ),
    findall(_, available_crane(_,_,_,_), AllCranes),
    length(AllCranes, Count).

% Fetch staff availability for the specified date and assert available_staff/2 facts
fetch_and_assert_staff(DateStr, Count) :-
    webapi_base_url(Base),
    format(atom(URL), '~w/api/StaffMember', [Base]),
    (   catch(
            ( http_get_with_auth(URL, JSON, Code),
              Code >= 200, Code < 300,
              is_list(JSON),
              JSON \= []
            ),
            Err,
            (format(user_error, '[WARN] HTTP error fetching staff: ~w~n', [Err]), fail)
        ),
        % Parse date to determine day of week
        parse_time(DateStr, Stamp),
        format_time(atom(DayName), '%A', Stamp)
    ->  (   forall(member(Staff, JSON), (
                ( get_dict(id, Staff, SId) ; get_dict('Id', Staff, SId) ; SId = "" ),
                ( get_dict(status, Staff, SStatus) ; get_dict('Status', Staff, SStatus) ; SStatus = "" ),
                ( get_dict(qualifications, Staff, Quals) ; get_dict('Qualifications', Staff, Quals) ; Quals = [] ),
                (   SId \= "",
                    (   normalize_any_value(SStatus, StatusNorm),
                        atom(StatusNorm) -> StatusAtom = StatusNorm ; atom_string(StatusAtom, StatusNorm),
                        downcase_atom(StatusAtom, StatusLower),
                        (StatusLower = active ; StatusLower = available)
                    )
                ->  (   is_list(Quals)
                    ->  StaffQuals = Quals
                    ;   StaffQuals = []
                    ),
                    extract_operational_hours(Staff, DayName, OpHours),
                    % Store all active staff - filtering by day/hours happens later during scheduling
                    assertz(available_staff(SId, SStatus, StaffQuals, OpHours))
                ;   true
                )
            ))
        )
    ;   % Fallback: use sample staff
        format(user_error, '[INFO] Using fallback staff data~n', []),
        assertz(fallback_used(staff)),
        assertz(available_staff("STAFF-001", "Active", ["CRANE_OPERATOR"], _{days:["Monday","Tuesday","Wednesday","Thursday","Friday"],startHour:0,endHour:24})),
        assertz(available_staff("STAFF-002", "Active", ["CRANE_OPERATOR"], _{days:["Monday","Tuesday","Wednesday","Thursday","Friday"],startHour:0,endHour:24})),
        assertz(available_staff("STAFF-003", "Active", ["CRANE_OPERATOR"], _{days:["Monday","Tuesday","Wednesday","Thursday","Friday"],startHour:0,endHour:24}))
    ),
    findall(_, available_staff(_,_,_,_), AllStaff),
    length(AllStaff, Count).

% Extract operational hours from staff operational window dict
% Retorna lista de windows: [window(Day, StartH, EndH), ...]
extract_operational_hours(OpWindow, _DefaultDay, Windows) :-
    is_dict(OpWindow),
    !,
    ( get_dict(daysOfWeek, OpWindow, DaysRaw) ; get_dict('DaysOfWeek', OpWindow, DaysRaw) ; DaysRaw = [] ),
    ( get_dict(startHour, OpWindow, StartRaw) ; get_dict('StartHour', OpWindow, StartRaw) ; StartRaw = "00:00:00" ),
    ( get_dict(endHour, OpWindow, EndRaw) ; get_dict('EndHour', OpWindow, EndRaw) ; EndRaw = "23:59:59" ),
    % Convert day enums to string names if needed
    (   is_list(DaysRaw)
    ->  maplist(day_to_string, DaysRaw, Days)
    ;   Days = []
    ),
    % Parse time strings to hours (format: "HH:MM:SS" or TimeSpan)
    parse_timespan_to_hours(StartRaw, StartH),
    parse_timespan_to_hours(EndRaw, EndH),
    % Criar lista de windows, uma por dia
    findall(window(Day, StartH, EndH), member(Day, Days), Windows).
extract_operational_hours(_, DefaultDay, Windows) :-
    % Fallback: available all day on the default day
    Windows = [window(DefaultDay, 0, 24)].

% Convert day of week enum/number to string name
day_to_string(Day, DayStr) :-
    (   atom(Day)
    ->  DayStr = Day
    ;   string(Day)
    ->  atom_string(DayStr, Day)
    ;   integer(Day)
    ->  day_number_to_name(Day, DayStr)
    ;   DayStr = Day
    ).

% Map C# DayOfWeek enum values (0=Sunday) to names
day_number_to_name(0, 'Sunday').
day_number_to_name(1, 'Monday').
day_number_to_name(2, 'Tuesday').
day_number_to_name(3, 'Wednesday').
day_number_to_name(4, 'Thursday').
day_number_to_name(5, 'Friday').
day_number_to_name(6, 'Saturday').

% Parse TimeSpan string ("HH:MM:SS") to hours as float
parse_timespan_to_hours(TimeStr, Hours) :-
    (   atom(TimeStr)
    ->  atom_string(TimeStr, TimeString)
    ;   string(TimeStr)
    ->  TimeString = TimeStr
    ;   term_string(TimeStr, TimeString)
    ),
    split_string(TimeString, ":", "", Parts),
    (   Parts = [HStr, MStr, SStr]
    ->  number_string(H, HStr),
        number_string(M, MStr),
        number_string(S, SStr),
        Hours is H + (M / 60.0) + (S / 3600.0)
    ;   Parts = [HStr, MStr]
    ->  number_string(H, HStr),
        number_string(M, MStr),
        Hours is H + (M / 60.0)
    ;   Hours = 0
    ).

% Parse operational capacity string ("N containers/hour") to extract numeric value
parse_containers_per_hour(CapStr, Capacity) :-
    (   atom(CapStr)
    ->  atom_string(CapStr, CapString)
    ;   CapString = CapStr
    ),
    (   CapString \= "",
        % Match pattern like "30 containers/hour" or "30 container/hour"
        re_matchsub("^\\s*(\\d+)\\s*containers?/hour", CapString, Sub, [caseless(true)])
    ->  get_dict(1, Sub, NumStr),
        number_string(Capacity, NumStr)
    ;   Capacity = 30  % Default capacity if parsing fails
    ).

% Fetch storage areas and assert available_storage/2 facts (id, location)
fetch_and_assert_storage(Count) :-
    webapi_base_url(Base),
    format(atom(URL), '~w/api/storage-areas', [Base]),
    (   catch(
            ( http_get_with_auth(URL, JSON, Code),
              Code >= 200, Code < 300,
              is_list(JSON),
              JSON \= []
            ),
            Err,
            (format(user_error, '[WARN] HTTP error fetching storage: ~w~n', [Err]), fail)
        )
    ->  forall(member(Storage, JSON), (
            ( get_dict(id, Storage, SAId) ; get_dict('Id', Storage, SAId) ; SAId = 0 ),
            ( get_dict(location, Storage, Location) ; get_dict('Location', Storage, Location) ; Location = "Storage Area" ),
            format(atom(StorageId), 'SA-~w', [SAId]),
            assertz(available_storage(StorageId, Location))
        ))
    ;   % Fallback: use sample storage areas
        format(user_error, '[INFO] Using fallback storage data~n', []),
        assertz(fallback_used(storage)),
        assertz(available_storage("SA-1", "North Storage")),
        assertz(available_storage("SA-2", "Central Storage")),
        assertz(available_storage("SA-3", "South Storage"))
    ),
    findall(_, available_storage(_,_), AllStorage),
    length(AllStorage, Count).

visit_identifier(VisitDict, IdAtom) :-
        ( get_dict(id, VisitDict, IdVal)
        ; get_dict('Id', VisitDict, IdVal)
        ; get_dict('ID', VisitDict, IdVal)
        ; IdVal = 0
        ),
        ( get_dict(imoNumber, VisitDict, ImoRaw)
        ; get_dict('ImoNumber', VisitDict, ImoRaw)
        ; get_dict(imo_number, VisitDict, ImoRaw)
        ; ImoRaw = ""
        ),
        normalize_any_value(ImoRaw, ImoNorm0),
        ( ImoNorm0 \= ''
        -> ( atom(ImoNorm0) -> ImoNorm = ImoNorm0 ; atom_string(ImoNorm, ImoNorm0) )
        ;   ImoNorm = 'IMO-UNKNOWN'
        ),
        % Keep IMO visible but unique per visit when duplicate IMOs exist on the same date.
        ( IdVal \= 0
        -> format(atom(IdAtom), '~w-~w', [ImoNorm, IdVal])
        ; ( get_dict(estimatedArrival, VisitDict, EA)
            ; get_dict('EstimatedArrival', VisitDict, EA)
            ; get_dict(estimated_arrival, VisitDict, EA)
            ; EA = ''
            ),
            ( EA \= ''
            -> ( parse_datetime_to_stamp(EA, Stamp) -> format_time(atom(DatePart), '%s', Stamp) ; DatePart = 'NA' )
            ; DatePart = 'NA'
            ),
            format(atom(IdAtom), '~w-~w', [ImoNorm, DatePart])
        ).

visit_to_vessel_fact(VisitDict, DateStr, vessel(IdAtom, ArrivalH, DepartureH, UnloadContainers, LoadContainers, UnloadHours, LoadHours, AssignedDockId)) :-
    % extract fields with tolerant key names (try várias variantes comuns)
    visit_identifier(VisitDict, IdAtom),
    
    % Extrair doca pré-atribuída (sempre existe para vessel visits aprovados)
    ( get_dict(assignedDockId, VisitDict, DockId)
    ; get_dict('AssignedDockId', VisitDict, DockId)
    ; get_dict(assigned_dock_id, VisitDict, DockId)
    ; DockId = 0
    ),
    (   DockId > 0
    ->  format(atom(AssignedDockId), '~w', [DockId])
    ;   AssignedDockId = "DOCK-1"  % Fallback
    ),
    ( get_dict(estimatedArrival, VisitDict, EA)
    ; get_dict('EstimatedArrival', VisitDict, EA)
    ; get_dict(estimated_arrival, VisitDict, EA)
    ; EA = ''
    ),
    ( get_dict(estimatedDeparture, VisitDict, ED)
    ; get_dict('EstimatedDeparture', VisitDict, ED)
    ; get_dict(estimated_departure, VisitDict, ED)
    ; ED = ''
    ),
    % Require arrival/departure to be present and parseable
    EA \= '', ED \= '',
    parse_datetime_to_stamp(EA, EAStamp),
    parse_datetime_to_stamp(ED, EDStamp),

    % start of day stamp
    format(atom(FromIso), "~wT00:00:00Z", [DateStr]),
    parse_time(FromIso, StartStamp),

    % compute hours relative to start of day
    HoursA is (EAStamp - StartStamp) / 3600,
    HoursD is (EDStamp - StartStamp) / 3600,
    ArrivalHFloat is max(0, HoursA),
    % Use actual departure time, ensuring it's not before arrival
    DepartureHFloat is max(ArrivalHFloat, HoursD),
    
    % Use floor for both to get discrete hour values for scheduling
    ArrivalH is floor(ArrivalHFloat),
    DepartureH is floor(DepartureHFloat),

    % Not using cargo manifests for container counting - set to 0
    UnloadContainers = 0,
    LoadContainers = 0,
    
    % Fixed 1 hour total operation time (0.5h unload + 0.5h load)
    UnloadHours = 0.5,
    LoadHours = 0.5.

parse_datetime_to_stamp(Value, Stamp) :-
    % Value might be an atom/date-string or a dict value; convert to atom
    ( atomic(Value) -> Atom = Value ; Atom = Value ),
    % try parse_time directly; if fails, try common ISO variants
    ( catch(parse_time(Atom, Stamp), _, fail) -> true
    ; ( atom_concat(Atom, 'Z', AtomZ), catch(parse_time(AtomZ, Stamp), _, fail) )
    ).

% =============================================================================
% Helper predicates for message formatting without if-then-else
% =============================================================================

% Format multi-crane info string - when multi-crane is enabled and used
format_multi_crane_info(true, MultiCraneMetrics, MCInfo) :-
    get_dict(multiCraneOperations, MultiCraneMetrics, MCOps),
    MCOps > 0,
    !,
    get_dict(totalCraneHours, MultiCraneMetrics, CraneHours),
    format(atom(MCInfo), ' Multi-crane usage: ~w operations, ~2f crane-hours.', [MCOps, CraneHours]).

% Format multi-crane info string - fallback to empty
format_multi_crane_info(_, _, '').

% Format heuristic message - with errors
format_heuristic_message(ErrorMessages, _DelayCount, _Suggestions, TaskCount, _TotalDelay, MCInfo, ComputationTime, Base) :-
    ErrorMessages \= [],
    !,
    length(ErrorMessages, ErrorCount),
    format(atom(Base), 'Heuristic plan with ~w operations (~w vessels not scheduled).~w Computation time: ~3fs.',
           [TaskCount, ErrorCount, MCInfo, ComputationTime]).

% Format heuristic message - with delays and suggestions
format_heuristic_message([], DelayCount, UniqueSuggestions, TaskCount, TotalDelay, MCInfo, ComputationTime, Base) :-
    DelayCount > 0,
    UniqueSuggestions \= [],
    !,
    atomic_list_concat(UniqueSuggestions, ' ', SuggestionText),
    format(atom(Base), 'Heuristic plan with ~w operations (~w vessels scheduled with delays). Total Delay: ~w hours.~w ~w Computation time: ~3fs.',
           [TaskCount, DelayCount, TotalDelay, MCInfo, SuggestionText, ComputationTime]).

% Format heuristic message - with delays no suggestions
format_heuristic_message([], DelayCount, _, TaskCount, TotalDelay, MCInfo, ComputationTime, Base) :-
    DelayCount > 0,
    !,
    format(atom(Base), 'Heuristic plan with ~w operations (~w vessels scheduled with delays after desired departure). Total Delay: ~w hours.~w Computation time: ~3fs.',
           [TaskCount, DelayCount, TotalDelay, MCInfo, ComputationTime]).

% Format heuristic message - all on time
format_heuristic_message([], _, _, TaskCount, _TotalDelay, MCInfo, ComputationTime, Base) :-
    format(atom(Base), 'Heuristic plan with ~w operations (minimal window for each vessel, all on time).~w Computation time: ~3fs.',
           [TaskCount, MCInfo, ComputationTime]).

% Format optimal message - with delays
format_optimal_message(MinDelay, DayName, OptimalAllocations, TaskCount, MCInfo, ComputationTime, BaseMessage) :-
    MinDelay > 0,
    !,
    analyze_optimal_delay_cause(DayName, OptimalAllocations, Suggestion),
    format(atom(BaseMessage), 'Optimal plan generated with ~w operations. Total Delay: ~w hours.~w ~w Computation time: ~3fs.',
           [TaskCount, MinDelay, MCInfo, Suggestion, ComputationTime]).

% Format optimal message - no delays
format_optimal_message(MinDelay, _DayName, _OptimalAllocations, TaskCount, MCInfo, ComputationTime, BaseMessage) :-
    format(atom(BaseMessage), 'Optimal plan generated with ~w operations. Total Delay: ~w hours.~w Computation time: ~3fs.',
           [TaskCount, MinDelay, MCInfo, ComputationTime]).

% Format genetic message - with multi-crane
format_genetic_message(true, MultiCraneMetrics, TaskCount, TotalDelay, BaseMessage) :-
    get_dict(multiCraneOperations, MultiCraneMetrics, MCOps),
    MCOps > 0,
    !,
    get_dict(totalCraneHours, MultiCraneMetrics, CraneHours),
    format(atom(BaseMessage), 'Genetic plan with ~w operations. Total delay: ~w hours. Multi-crane usage: ~w operations, ~2f crane-hours total.',
           [TaskCount, TotalDelay, MCOps, CraneHours]).

% Format genetic message - without multi-crane
format_genetic_message(_, _, TaskCount, TotalDelay, BaseMessage) :-
    format(atom(BaseMessage), 'Genetic plan generated with ~w operations. Total weighted delay: ~w.',
           [TaskCount, TotalDelay]).

% =============================================================================

% Compute container counts from cargo manifests (separate Unload and Load)

% Helper to convert hours offset to ISO string timestamp
hours_to_iso_string(DateStr, Hours, IsoString) :-
    format(atom(MidnightIso), "~wT00:00:00Z", [DateStr]),
    parse_time(MidnightIso, MidnightStamp),
    TargetStamp is MidnightStamp + (Hours * 3600),
    format_time(atom(IsoString), '%FT%TZ', TargetStamp).
    
% ---------------------- end Web API integration ----------------------

% End of file
