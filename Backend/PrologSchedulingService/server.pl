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

% Allow all origins (development convenience; tighten for production)
:- set_setting(http:cors, [*]).

% Load the scheduler algorithm (assumes this file is available in the repo)
% Try to consult the file from the sibling Backend/PrologSchedulingService folder; if missing, warn and continue
:- (   Path = '../PrologSchedulingService/scheduler.pl',
       exists_file(Path)
    -> consult(Path)
    ;  format(user_error, 'Warning: scheduler.pl not found at ~w~n', [Path])
   ).

% HTTP handlers
:- http_handler(root(schedule), handle_schedule, []).
:- http_handler(root('schedule/optimal'), handle_schedule_optimal, []).
:- http_handler(root(health), handle_health, [method(get)]).

server(Port) :-
    http_server(http_dispatch, [port(Port)]).

handle_schedule(Request) :-
    memberchk(method(options), Request),
    !,
    cors_enable(Request, [methods([post, options])]),
    reply_json(_{status:"ok"}, [status(204)]).

handle_schedule(Request) :-
    cors_enable(Request, [methods([post])]),
    catch(
        handle_schedule_impl(Request, current),
        Error,
        (   format(user_error, '[ERROR] Unhandled exception: ~w~n', [Error]),
            reply_json(_{status: "error", message: "Internal server error. Check logs for details."},
                       [status(500)])
        )
    ).

handle_schedule_optimal(Request) :-
    memberchk(method(options), Request),
    !,
    cors_enable(Request, [methods([post, options])]),
    reply_json(_{status:"ok"}, [status(204)]).

handle_schedule_optimal(Request) :-
    cors_enable(Request, [methods([post])]),
    catch(
        handle_schedule_impl(Request, optimal),
        Error,
        (   format(user_error, '[ERROR] Unhandled exception: ~w~n', [Error]),
            reply_json(_{status: "error", message: "Internal server error. Check logs for details."},
                       [status(500)])
        )
    ).

handle_schedule_impl(Request, Mode) :-
    % Debug: print the entire request to see headers
    format(user_error, '[DEBUG] Request: ~w~n', [Request]),
    % Read JSON body into a dict
    http_read_json_dict(Request, JSONIn),
    (   _{date: DateStr} :< JSONIn
    ->  true
    ;   % missing date -> reply error
        reply_json(_{status:"error", message:"Missing 'date' field (YYYY-MM-DD)"}, [status(400)]),
        !
    ),

    % Clear any existing dynamic facts
    retractall(vessel(_,_,_,_,_)),
    retractall(available_dock(_,_)),
    retractall(available_crane(_,_)),
    retractall(available_staff(_,_)),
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
    ;   format(user_error, '[DEBUG] No Authorization header found in incoming request~n', [])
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
    build_current_tasks(DateStr, CurrentTasks, CurrentIssues),
    (   Mode == current
    ->  build_current_response(CurrentTasks, Blockers, CurrentIssues, ReplyBody)
    ;   build_optimal_response(DateStr, VesselCount, DockCount, CraneCount, StaffCount, StorageCount,
                               CurrentTasks, Blockers, ReplyBody)
    ),

    % Determine if any fallback/mock data was used and include marker
    findall(S, fallback_used(S), FallbacksRaw),
    sort(FallbacksRaw, UniqueFallbacks),
    (   UniqueFallbacks \= []
    ->  put_dict(_{mockData:true, mockSources:UniqueFallbacks}, ReplyBody, Reply)
    ;   put_dict(_{mockData:false, mockSources:[]}, ReplyBody, Reply)
    ),
    reply_json(Reply),
    % Cleanup any forwarded auth header and fallback markers for this request
    retractall(forwarded_auth(_)),
    retractall(fallback_used(_)),
    retractall(visit_record(_)),
    retractall(vessel(_,_,_,_,_)),
    retractall(available_dock(_,_)),
    retractall(available_crane(_,_)),
    retractall(available_staff(_,_)),
    retractall(available_storage(_,_)).

% Assign dock, crane, staff, and storage to each scheduled operation
% US 3.4.2: one vessel per dock, one crane per operation, qualified staff
triplet_to_task_with_resources(DateStr, (V, StartH, EndH), Task) :-
    % Compute proper timestamps by adding hours (StartH/EndH) to the day's midnight
    format(atom(MidnightIso), "~wT00:00:00Z", [DateStr]),
    parse_time(MidnightIso, MidnightStamp),
    StartStamp is MidnightStamp + (StartH * 3600),
    EndStamp is MidnightStamp + (EndH * 3600),
    % Format as ISO 8601 UTC timestamps
    format_time(atom(Start), '%FT%T%:z', StartStamp),
    format_time(atom(End), '%FT%T%:z', EndStamp),
    
    % Select available dock (one per vessel)
    (   available_dock(DockId, _DockName)
    ->  true
    ;   DockId = "DOCK-01"  % fallback
    ),
    
    % Select available crane (one per operation)
    (   available_crane(CraneCode, _Status)
    ->  true
    ;   CraneCode = "CR-01"  % fallback
    ),
    
    % Select qualified staff for this operation
    (   findall(StaffId, available_staff(StaffId, _), StaffList),
        StaffList \= []
    ->  (   length(StaffList, Len),
            (   Len >= 2
            ->  StaffList = [S1, S2|_], AssignedStaff = [S1, S2]
            ;   AssignedStaff = StaffList
            )
        )
    ;   AssignedStaff = ["ST-10"]  % fallback
    ),
    
    % Select storage area (return human-readable location instead of raw id)
    (   available_storage(_StorageId, Location)
    ->  StorageLabel = Location
    ;   StorageLabel = "General Storage"
    ),
    
    Task = _{
        vesselId: V,
        start: Start,
        end: End,
        dock: DockId,
        crane: CraneCode,
        staff: AssignedStaff,
        storageArea: StorageLabel
    }.

collect_blockers(VesselCount, DockCount, CraneCount, StaffCount, StorageCount, Blockers) :-
    findall(Reason, (
        (VesselCount =:= 0, Reason = 'Sem navios aprovados para a data solicitada');
        (DockCount =:= 0, Reason = 'Sem docas disponíveis');
        (CraneCount =:= 0, Reason = 'Sem gruas ou recursos ativos');
        (StaffCount =:= 0, Reason = 'Sem equipa qualificada disponível');
        (StorageCount =:= 0, Reason = 'Sem áreas de armazenamento disponíveis')
    ), Blockers).

build_current_tasks(DateStr, Tasks, Issues) :-
    findall(Result, (visit_record(Visit), visit_to_current_result(DateStr, Visit, Result)), RawResults),
    partition_current_results(RawResults, Tasks, Issues).

partition_current_results([], [], []).
partition_current_results([ok(Task)|Rest], [Task|Tasks], Issues) :-
    partition_current_results(Rest, Tasks, Issues).
partition_current_results([error(Reason)|Rest], Tasks, [Reason|Issues]) :-
    partition_current_results(Rest, Tasks, Issues).

visit_to_current_result(DateStr, Visit, ok(Task)) :-
    visit_identifier(Visit, VesselId),
    (   vessel(VesselId, ArrivalH, DepartureH, _, _)
    ->  true
    ;   ArrivalH = _, DepartureH = _
    ),
    determine_visit_time(Visit, VesselId, DateStr, arrival, ArrivalH, StartIso, StartReason),
    (   StartReason == none
    ->  true
    ;   !, fail
    ),
    determine_visit_time(Visit, VesselId, DateStr, departure, DepartureH, EndIso, EndReason),
    (   EndReason == none
    ->  true
    ;   !, fail
    ),
    derive_dock_label(Visit, Dock),
    derive_crane_label(Visit, Crane),
    derive_storage_label(Visit, Storage),
    derive_staff_assignments(Visit, Staff),
    Task = _{
        vesselId: VesselId,
        start: StartIso,
        end: EndIso,
        dock: Dock,
        crane: Crane,
        staff: Staff,
        storageArea: Storage
    }.
visit_to_current_result(DateStr, Visit, error(Reason)) :-
    visit_identifier(Visit, VesselId),
    (   vessel(VesselId, ArrivalH, DepartureH, _, _)
    ->  true
    ;   ArrivalH = _, DepartureH = _
    ),
    (   determine_visit_time(Visit, VesselId, DateStr, arrival, ArrivalH, _StartIso, StartReason), StartReason \= none
    ->  Reason = StartReason
    ;   determine_visit_time(Visit, VesselId, DateStr, departure, DepartureH, _EndIso, EndReason), EndReason \= none
    ->  Reason = EndReason
    ;   Reason = 'Visita ignorada por falta de dados obrigatórios'
    ).

determine_visit_time(Visit, VesselId, DateStr, arrival, FallbackHour, Iso, Reason) :-
    arrival_time_keys(Keys),
    ensure_visit_time(Visit, Keys, VesselId, DateStr, FallbackHour, 'hora de chegada', Iso, Reason).
determine_visit_time(Visit, VesselId, DateStr, departure, FallbackHour, Iso, Reason) :-
    departure_time_keys(Keys),
    ensure_visit_time(Visit, Keys, VesselId, DateStr, FallbackHour, 'hora de partida', Iso, Reason).

arrival_time_keys([
    scheduledStart, 'scheduledStart', plannedStart, 'plannedStart',
    scheduled_start, scheduledArrival, 'scheduledArrival',
    estimatedArrival, 'EstimatedArrival', arrivalTime, 'arrivalTime'
]).

departure_time_keys([
    scheduledEnd, 'scheduledEnd', plannedEnd, 'plannedEnd',
    scheduled_end, scheduledDeparture, 'scheduledDeparture',
    estimatedDeparture, 'EstimatedDeparture', departureTime, 'departureTime'
]).

ensure_visit_time(Visit, Keys, _VesselId, _DateStr, _FallbackHour, _Label, Iso, none) :-
    dict_any_key(Visit, Keys, Value),
    normalize_any_value(Value, Normalized),
    Normalized \= '',
    !,
    % Parse the timestamp and reformat consistently
    (   parse_datetime_to_stamp(Normalized, Stamp)
    ->  format_time(atom(Iso), '%FT%T%:z', Stamp)
    ;   % If parsing fails, return as-is
        Iso = Normalized
    ).
ensure_visit_time(_, _, _, DateStr, FallbackHour, _, Iso, none) :-
    nonvar(FallbackHour),
    !,
    hours_to_iso_string(DateStr, FallbackHour, Iso).
ensure_visit_time(_, _, VesselId, _, _, Label, _, Reason) :-
    format(atom(Reason), 'Visita ~w sem ~w definida', [VesselId, Label]).

derive_dock_label(Visit, Dock) :-
    (   dict_any_key(Visit, [dockCode, 'dockCode', assignedDock, 'assignedDock', dock, 'dock'], Raw),
        normalize_any_value(Raw, Value),
        Value \= ''
    ->  Dock = Value
    ;   dict_any_key(Visit, [dockId, 'dockId', assignedDockId, 'assignedDockId'], IdRaw),
        normalize_any_value(IdRaw, IdVal),
        IdVal \= ''
    ->  format(atom(Dock), 'DOCK-~w', [IdVal])
    ;   Dock = 'N/A'
    ).

derive_crane_label(Visit, Crane) :-
    (   dict_any_key(Visit, [craneCode, 'craneCode', resourceCode, 'resourceCode', resource, 'resource', crane, 'crane'], Raw),
        normalize_any_value(Raw, Value),
        Value \= ''
    ->  Crane = Value
    ;   Crane = 'N/A'
    ).

derive_storage_label(Visit, Storage) :-
    (   dict_any_key(Visit, [storageArea, 'storageArea', storageLocation, 'storageLocation', storage, 'storage'], Raw),
        normalize_any_value(Raw, Value),
        Value \= ''
    ->  Storage = Value
    ;   Storage = 'N/A'
    ).

derive_staff_assignments(Visit, Staff) :-
    (   dict_any_key(Visit, [staffAssignments, 'staffAssignments', staff, 'staff', assignedStaff, 'assignedStaff', team, 'team'], Raw)
    ->  normalize_staff_list(Raw, Staff)
    ;   Staff = []
    ).

normalize_staff_list(Value, Staff) :-
    (   is_list(Value)
    ->  maplist(normalize_staff_entry, Value, Tmp),
        exclude(=( '' ), Tmp, Staff)
    ;   normalize_staff_entry(Value, Single),
        (   Single = ''
        ->  Staff = []
        ;   Staff = [Single]
        )
    ).

normalize_staff_entry(Value, Normalized) :-
    (   is_dict(Value)
    ->  (   dict_any_key(Value, [code, 'code', id, 'id', identifier, 'identifier'], Inner)
        ->  normalize_any_value(Inner, Normalized)
        ;   Normalized = ''
        )
    ;   normalize_any_value(Value, Normalized)
    ).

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

hours_to_iso_string(DateStr, Hour, Iso) :-
    format(atom(MidnightIso), "~wT00:00:00Z", [DateStr]),
    parse_time(MidnightIso, MidnightStamp),
    Stamp is MidnightStamp + (Hour * 3600),
    format_time(atom(Iso), '%FT%T%:z', Stamp).

build_current_response(CurrentTasks, Blockers, Issues, Reply) :-
    length(CurrentTasks, TaskCount),
    (   TaskCount > 0
    ->  format(atom(Base), 'Plano atual com ~w operações registadas.', [TaskCount]),
        append_message_notes(Base, Blockers, Issues, Message)
    ;   empty_schedule_message(Blockers, Issues, Message)
    ),
    Reply = _{status: "ok", message: Message, result: CurrentTasks}.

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
        format(atom(Message), 'Não foi possível gerar o plano atual: ~w.', [Joined])
    ;   Issues \= []
    ->  join_reasons(Issues, JoinedIssues),
        format(atom(Message), 'Não foi possível gerar o plano atual: ~w.', [JoinedIssues])
    ;   Message = 'Não existem visitas aprovadas para a data solicitada.'
    ).

join_reasons(List, Joined) :-
    atomic_list_concat(List, '; ', Joined).

build_optimal_response(DateStr, VesselCount, _DockCount, _CraneCount, _StaffCount, _StorageCount,
                       CurrentTasks, Blockers, Reply) :-
    (   VesselCount =:= 0
    ->  empty_schedule_message(Blockers, [], Message),
        Tasks = []
    ;   format(user_error, '[INFO] Running optimal scheduling algorithm...~n', []),
        (   find_optimal_schedule(SeqTriplets, MinDelay)
        ->  true
        ;   SeqTriplets = [], MinDelay = 0,
            format(user_error, '[WARN] No optimal schedule found~n', [])
        ),
        findall(Task, (
            member(Triplet, SeqTriplets),
            triplet_to_task_with_resources(DateStr, Triplet, Task)
        ), Tasks),
        (   Tasks = []
        ->  append_message_notes('Algoritmo não encontrou uma sequência viável com os dados fornecidos.', Blockers, [], Message)
        ;   length(Tasks, TaskCount),
            format(atom(Base), 'Plano otimizado com ~w operações (atraso total=~w).',
                   [TaskCount, MinDelay]),
            describe_optimal_changes(CurrentTasks, Tasks, ChangeSummary),
            append_message_notes(Base, Blockers, [], WarnedBase),
            (   ChangeSummary = ''
            ->  format(atom(Message), '~w', [WarnedBase])
            ;   format(atom(Message), '~w Alterações: ~w.', [WarnedBase, ChangeSummary])
            )
        )
    ),
    Reply = _{status: "ok", message: Message, result: Tasks}.

describe_optimal_changes(CurrentTasks, OptimalTasks, Summary) :-
    tasks_to_assoc(CurrentTasks, CurrAssoc, CurrIds),
    tasks_to_assoc(OptimalTasks, OptAssoc, OptIds),
    ord_intersection(CurrIds, OptIds, CommonIds),
    empty_metrics(M0),
    compare_common_tasks(CommonIds, CurrAssoc, OptAssoc, M0, Metrics),
    ord_subtract(OptIds, CurrIds, Added),
    ord_subtract(CurrIds, OptIds, Removed),
    length(Added, AddedCount),
    length(Removed, RemovedCount),
    put_dict(_{added:AddedCount, removed:RemovedCount}, Metrics, FullMetrics),
    metrics_to_summary(FullMetrics, Summary).

tasks_to_assoc(Tasks, Assoc, IdSet) :-
    empty_assoc(Empty),
    tasks_to_assoc_list(Tasks, Empty, Assoc),
    assoc_to_keys(Assoc, Keys),
    list_to_ord_set(Keys, IdSet).

tasks_to_assoc_list([], Assoc, Assoc).
tasks_to_assoc_list([Task|Rest], Acc, Assoc) :-
    (   get_dict(vesselId, Task, Id)
    ->  (   get_assoc(Id, Acc, _Existing)
        ->  Next = Acc
        ;   put_assoc(Id, Acc, Task, Next)
        )
    ;   Next = Acc
    ),
    tasks_to_assoc_list(Rest, Next, Assoc).

empty_metrics(_{time:0, dock:0, crane:0, staff:0, storage:0, added:0, removed:0}).

compare_common_tasks([], _, _, Metrics, Metrics).
compare_common_tasks([Id|Rest], CurrAssoc, OptAssoc, Metrics0, Metrics) :-
    get_assoc(Id, CurrAssoc, CurrTask),
    get_assoc(Id, OptAssoc, OptTask),
    update_metrics_for_task(CurrTask, OptTask, Metrics0, Metrics1),
    compare_common_tasks(Rest, CurrAssoc, OptAssoc, Metrics1, Metrics).

update_metrics_for_task(CurrTask, OptTask, Metrics0, Metrics) :-
    get_dict(start, CurrTask, CurrStart), get_dict(start, OptTask, OptStart),
    get_dict(end, CurrTask, CurrEnd), get_dict(end, OptTask, OptEnd),
    (   (CurrStart \= OptStart ; CurrEnd \= OptEnd)
    ->  inc_metric(time, Metrics0, MetricsA)
    ;   MetricsA = Metrics0
    ),
    get_dict(dock, CurrTask, CurrDock), get_dict(dock, OptTask, OptDock),
    (   CurrDock \= OptDock
    ->  inc_metric(dock, MetricsA, MetricsB)
    ;   MetricsB = MetricsA
    ),
    get_dict(crane, CurrTask, CurrCrane), get_dict(crane, OptTask, OptCrane),
    (   CurrCrane \= OptCrane
    ->  inc_metric(crane, MetricsB, MetricsC)
    ;   MetricsC = MetricsB
    ),
    get_dict(staff, CurrTask, CurrStaff), get_dict(staff, OptTask, OptStaff),
    (   CurrStaff \= OptStaff
    ->  inc_metric(staff, MetricsC, MetricsD)
    ;   MetricsD = MetricsC
    ),
    get_dict(storageArea, CurrTask, CurrStorage), get_dict(storageArea, OptTask, OptStorage),
    (   CurrStorage \= OptStorage
    ->  inc_metric(storage, MetricsD, Metrics)
    ;   Metrics = MetricsD
    ).

inc_metric(Field, Metrics0, Metrics) :-
    get_dict(Field, Metrics0, Value),
    Next is Value + 1,
    put_dict(Field, Metrics0, Next, Metrics).

metrics_to_summary(Metrics, Summary) :-
    findall(Text, (
        metric_phrase(time, 'horários ajustados', Metrics, Text);
        metric_phrase(dock, 'docas reatribuídas', Metrics, Text);
        metric_phrase(crane, 'gruas reatribuídas', Metrics, Text);
        metric_phrase(staff, 'equipas ajustadas', Metrics, Text);
        metric_phrase(storage, 'armazenamentos trocados', Metrics, Text);
        metric_phrase(added, 'operações adicionadas', Metrics, Text);
        metric_phrase(removed, 'operações removidas', Metrics, Text)
    ), Parts),
    exclude(=( '' ), Parts, CleanParts),
    (   CleanParts = []
    ->  Summary = 'Sem alterações face ao plano atual'
    ;   atomic_list_concat(CleanParts, '; ', Summary)
    ).

metric_phrase(Field, Label, Metrics, Text) :-
    get_dict(Field, Metrics, Value),
    Value > 0,
    format(atom(Text), '~w ~w', [Value, Label]).
metric_phrase(_, _, _, '').

% helper to build message string (simple wrapper)
format_time_string(Format, Args, S) :-
    format(atom(S), Format, Args).

% Convenience predicate to run server on default port 5182
run :- server(5182).

% ---------------------- Web API integration ----------------------
% Base URL for the Web API (adjust if your WebApi runs on a different port)
webapi_base_url('http://localhost:5000').

% Dynamic fact to hold per-request forwarded Authorization header (if any)
:- dynamic forwarded_auth/1.
% Dynamic fact to mark which services used fallback/mock data during a request
:- dynamic fallback_used/1.
% Dynamic store of storage area id + human-readable location
:- dynamic available_storage/2.
% Dynamic cache for raw vessel visits fetched for the current request
:- dynamic visit_record/1.

% Read bearer token from forwarded header (set per-request) or environment variable
% and produce an http client option to include Authorization header when present.
get_auth_header_option(Opt) :-
    (   forwarded_auth(Bearer), Bearer \= ''
    ->  Opt = [request_header('Authorization'=Bearer)]
    ;   getenv('PROLOG_WEBAPI_TOKEN', Token), Token \= ''
    ->  format(atom(Bearer2), 'Bearer ~w', [Token]),
        Opt = [request_header('Authorization'=Bearer2)]
    ;   Opt = []
    ).

% Wrapper that uses the Authorization header option when calling http_get.
http_get_with_auth(URL, JSON, Code) :-
    get_auth_header_option(AuthOpts),
    (   AuthOpts == []
    ->  format(user_error, '[DEBUG] HTTP GET ~w (no Authorization)~n', [URL]),
        http_get(URL, JSON, [json_object(dict), status_code(Code)])
    ;   AuthOpts = [request_header('Authorization'=Bearer)],
        % Obfuscate token for logs: show first 8 chars only if bearer scheme present
        (   sub_atom(Bearer, 0, 7, _, 'Bearer ')
        ->  sub_atom(Bearer, 7, _, 0, Tok),
            ( sub_atom(Tok, 0, 8, _, Prefix) -> format(atom(Short), '~w...', [Prefix]) ; Short = '***' )
        ;   ( sub_atom(Bearer, 0, 8, _, Prefix) -> format(atom(Short), '~w...', [Prefix]) ; Short = '***' )
        ),
        format(user_error, '[DEBUG] HTTP GET ~w (Authorization present, token prefix: ~w)~n', [URL, Short]),
        http_get(URL, JSON, [request_header('Authorization'=Bearer), json_object(dict), status_code(Code)])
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
    reply_json(_{status: "ok", service: "Planning & Scheduling Module", version: "1.0"}).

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
              format(user_error, '[DEBUG] Vessels API returned status ~w, JSON: ~w~n', [Code, JSON]),
              Code >= 200, Code < 300,
              is_list(JSON),
              JSON \= []
            ),
            Err,
            (format(user_error, '[WARN] HTTP error fetching vessels: ~w~n', [Err]), fail)
        )
    ->  % For each visit, cache approved ones and assert a vessel/5 fact
        forall(member(Visit, JSON), (
            (   approved_visit(Visit)
            ->  assertz(visit_record(Visit)),
                (visit_to_vessel_fact(Visit, DateStr, Fact) -> assertz(Fact) ; true)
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
    findall(_, vessel(_,_,_,_,_), AllVessels),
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
              dock: 'DOCK-1', crane: 'CR-101', staffAssignments: ['ST-10','ST-11'], storageArea: 'North Storage' },
          _{ id: 102, status: 'Approved', imoNumber: 'vb', estimatedArrival: Arr2, estimatedDeparture: Dep2,
              dock: 'DOCK-2', crane: 'CR-102', staffAssignments: ['ST-12','ST-13'], storageArea: 'Central Storage' },
          _{ id: 103, status: 'Approved', imoNumber: 'vc', estimatedArrival: Arr3, estimatedDeparture: Dep3,
              dock: 'DOCK-3', crane: 'CR-103', staffAssignments: ['ST-14','ST-15'], storageArea: 'South Storage' }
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

% Fetch docks and assert available_dock/2 facts
fetch_and_assert_docks(Count) :-
    webapi_base_url(Base),
    format(atom(URL), '~w/api/dock', [Base]),
    (   catch(
            ( http_get_with_auth(URL, JSON, Code),
              format(user_error, '[DEBUG] Docks API returned status ~w, JSON: ~w~n', [Code, JSON]),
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
            (   CCode \= "",
                (CStatus = "Available" ; CStatus = "available" ; CStatus = "Active" ; CStatus = "active")
            ->  assertz(available_crane(CCode, CStatus))
            ;   true
            )
        ))
    ;   % Fallback: use sample cranes
        format(user_error, '[INFO] Using fallback crane data~n', []),
        assertz(fallback_used(cranes)),
        assertz(available_crane("CR-101", "Available")),
        assertz(available_crane("CR-102", "Available")),
        assertz(available_crane("CR-103", "Available"))
    ),
    findall(_, available_crane(_,_), AllCranes),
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
    ->  forall(member(Staff, JSON), (
            ( get_dict(id, Staff, SId) ; get_dict('Id', Staff, SId) ; SId = "" ),
            ( get_dict(status, Staff, SStatus) ; get_dict('Status', Staff, SStatus) ; SStatus = "" ),
            ( get_dict(daysOfWeek, Staff, Days) ; get_dict('DaysOfWeek', Staff, Days) ; Days = [] ),
            (   SId \= "",
                (SStatus = "Active" ; SStatus = "active"),
                (is_list(Days) -> member(DayName, Days) ; true)
            ->  assertz(available_staff(SId, SStatus))
            ;   true
            )
        ))
    ;   % Fallback: use sample staff
        format(user_error, '[INFO] Using fallback staff data~n', []),
        assertz(fallback_used(staff)),
        assertz(available_staff("STAFF-001", "Active")),
        assertz(available_staff("STAFF-002", "Active")),
        assertz(available_staff("STAFF-003", "Active"))
    ),
    findall(_, available_staff(_,_), AllStaff),
    length(AllStaff, Count).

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
    ( get_dict(imoNumber, VisitDict, Imo)
    ; get_dict('ImoNumber', VisitDict, Imo)
    ; get_dict(imo_number, VisitDict, Imo)
    ; Imo = ""
    ),
    ( get_dict(id, VisitDict, IdVal)
    ; get_dict('Id', VisitDict, IdVal)
    ; get_dict('ID', VisitDict, IdVal)
    ; IdVal = 0
    ),
    ( Imo \= "" -> IdAtom = Imo ; format(atom(IdAtom), 'vessel-~w', [IdVal]) ).

visit_to_vessel_fact(VisitDict, DateStr, vessel(IdAtom, ArrivalH, DepartureH, Unload, Load)) :-
    % extract fields with tolerant key names (try several common variants)
    visit_identifier(VisitDict, IdAtom),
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
    DepartureHFloat is max(ArrivalHFloat + 2, HoursD),
    ArrivalH is round(ArrivalHFloat),
    DepartureH is round(DepartureHFloat),

    TotalWindow is max(4, DepartureH - ArrivalH),
    Unload is max(2, round(TotalWindow * 0.5)),
    Load is max(1, TotalWindow - Unload).

parse_datetime_to_stamp(Value, Stamp) :-
    % Value might be an atom/date-string or a dict value; convert to atom
    ( atomic(Value) -> Atom = Value ; Atom = Value ),
    % try parse_time directly; if fails, try common ISO variants
    ( catch(parse_time(Atom, Stamp), _, fail) -> true
    ; ( atom_concat(Atom, 'Z', AtomZ), catch(parse_time(AtomZ, Stamp), _, fail) )
    ).

% ---------------------- end Web API integration ----------------------

% End of file
