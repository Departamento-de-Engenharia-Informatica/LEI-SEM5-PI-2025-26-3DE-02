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

% Allow all origins (development convenience; tighten for production)
:- set_setting(http:cors, [*]).

% vessel/8: (VesselId, ArrivalH, DesiredDepartureH, UnloadContainers, LoadContainers, UnloadHours, LoadHours, AssignedDockId)
% UnloadContainers and LoadContainers are container counts from cargo manifests
% UnloadHours and LoadHours are computed based on crane capacity
% AssignedDockId é a doca pré-atribuída no sistema (sempre existe)
:- dynamic vessel/8.

% Load the optimal scheduler algorithm (consult para acesso aos predicados dinâmicos)
:- consult('optimal_scheduler.pl').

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
    retractall(vessel(_,_,_,_,_,_,_,_)),
    retractall(available_dock(_,_)),
    retractall(available_crane(_,_,_,_)),
    retractall(available_staff(_,_,_,_)),
    retractall(available_storage(_,_)).

% Assign dock, crane, staff, and storage to each scheduled operation
% US 3.4.2: one vessel per dock, one crane per operation, qualified staff
% Recalculate actual operation time using assigned crane's capacity
triplet_to_task_with_resources(DateStr, (V, StartH, _EndH), Task) :-
    % Get vessel container counts
    vessel(V, _ArrivalH, _DepartureH, UnloadContainers, LoadContainers, _, _),
    
    % Select available crane (one per operation)
    (   available_crane(CraneCode, _Status, RequiredQuals, CraneCapacity)
    ->  format(user_error, '[DEBUG] Selected crane ~w with RequiredQuals=~w, Capacity=~w containers/hour~n', [CraneCode, RequiredQuals, CraneCapacity])
    ;   CraneCode = "CR-01", RequiredQuals = [], CraneCapacity = 30,
        format(user_error, '[DEBUG] No crane available, using fallback CR-01~n', [])
    ),
    
    % Recalculate actual operation hours based on assigned crane's capacity and container counts
    ActualUnloadHours is max(1, ceiling(UnloadContainers / CraneCapacity)),
    ActualLoadHours is max(1, ceiling(LoadContainers / CraneCapacity)),
    ActualEndH is StartH + ActualUnloadHours + ActualLoadHours,
    
    format(user_error, '[DEBUG] Vessel ~w: UnloadContainers=~w, LoadContainers=~w, CraneCapacity=~w containers/hour~n', 
           [V, UnloadContainers, LoadContainers, CraneCapacity]),
    format(user_error, '[DEBUG] Vessel ~w: ActualUnloadHours=~w, ActualLoadHours=~w, StartH=~w, ActualEndH=~w~n',
           [V, ActualUnloadHours, ActualLoadHours, StartH, ActualEndH]),
    
    % Compute proper timestamps using recalculated end time
    format(atom(MidnightIso), "~wT00:00:00Z", [DateStr]),
    parse_time(MidnightIso, MidnightStamp),
    StartStamp is MidnightStamp + (StartH * 3600),
    EndStamp is MidnightStamp + (ActualEndH * 3600),
    % Format as ISO 8601 UTC timestamps
    format_time(atom(Start), '%FT%T%:z', StartStamp),
    format_time(atom(End), '%FT%T%:z', EndStamp),
    
    % Select available dock (one per vessel)
    (   available_dock(DockId, _DockName)
    ->  true
    ;   DockId = "DOCK-01"  % fallback
    ),
    
    % Parse date to get day of week for staff availability check
    format(atom(MidnightIsoCheck), "~wT00:00:00Z", [DateStr]),
    parse_time(MidnightIsoCheck, StampCheck),
    format_time(atom(DayName), '%A', StampCheck),
    format(user_error, '[DEBUG] Operation day: ~w, window: ~w-~w~n', [DayName, StartH, EndH]),
    
    % Select qualified staff for this operation (must have crane qualifications and be available during operation window)
    (   find_qualified_staff(RequiredQuals, DayName, StartH, EndH, QualifiedStaff),
        QualifiedStaff \= []
    ->  (   format(user_error, '[DEBUG] Found ~w qualified staff: ~w~n', [QualifiedStaff, QualifiedStaff]),
            length(QualifiedStaff, Len),
            (   Len >= 2
            ->  QualifiedStaff = [S1, S2|_], AssignedStaff = [S1, S2]
            ;   AssignedStaff = QualifiedStaff
            ),
            format(user_error, '[DEBUG] Assigned staff: ~w~n', [AssignedStaff])
        )
    ;   AssignedStaff = ["ST-10"],
        format(user_error, '[DEBUG] No qualified staff found, using fallback ST-10~n', [])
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

% Find staff qualified for the crane and available during the operation window
find_qualified_staff(RequiredQuals, DayName, StartH, EndH, QualifiedStaff) :-
    format(user_error, '[DEBUG] Looking for staff with quals=~w, day=~w, hours=~w-~w~n', [RequiredQuals, DayName, StartH, EndH]),
    findall(StaffId, (
        available_staff(StaffId, _Status, StaffQuals, OpHours),
        format(user_error, '[DEBUG] Checking staff ~w: quals=~w, opHours=~w~n', [StaffId, StaffQuals, OpHours]),
        % Check if staff has all required qualifications for the crane
        (   RequiredQuals = []
        ->  format(user_error, '[DEBUG] Staff ~w: no quals required (PASS)~n', [StaffId]),
            true  % No qualifications required
        ;   (   has_all_qualifications(StaffQuals, RequiredQuals)
            ->  format(user_error, '[DEBUG] Staff ~w: has all required quals (PASS)~n', [StaffId])
            ;   format(user_error, '[DEBUG] Staff ~w: missing required quals (FAIL)~n', [StaffId]),
                fail
            )
        ),
        % Check if operation window overlaps with staff operational hours
        (   staff_available_in_window(OpHours, DayName, StartH, EndH)
        ->  format(user_error, '[DEBUG] Staff ~w: available in time window (PASS)~n', [StaffId])
        ;   format(user_error, '[DEBUG] Staff ~w: not available in time window (FAIL)~n', [StaffId]),
            fail
        )
    ), QualifiedStaff),
    format(user_error, '[DEBUG] Final qualified staff list: ~w~n', [QualifiedStaff]).

% Check if staff has all required qualifications
has_all_qualifications(StaffQuals, RequiredQuals) :-
    forall(member(Req, RequiredQuals), member(Req, StaffQuals)).

% Check if staff is available during the operation window
staff_available_in_window(OpHours, DayName, StartH, EndH) :-
    get_dict(days, OpHours, Days),
    get_dict(startHour, OpHours, StaffStartH),
    get_dict(endHour, OpHours, StaffEndH),
    % Staff must work on this day
    member(DayName, Days),
    % Normalize operation hours to 24-hour format (handle multi-day operations)
    % If operation spans multiple days, we need to check if staff hours overlap with any part
    NormStartH is StartH mod 24,
    NormEndH is EndH mod 24,
    % Check if operation window overlaps with staff hours
    % Case 1: Operation within same day (not wrapping around midnight)
    (   NormEndH > NormStartH,
        NormStartH >= StaffStartH,
        NormEndH =< StaffEndH
    ;   % Case 2: Operation wraps around midnight (e.g., 22:00 to 02:00)
        NormEndH =< NormStartH,
        (   (NormStartH >= StaffStartH, StaffEndH >= 23.9)  % Staff works late into the night
        ;   (NormEndH =< StaffEndH, StaffStartH =< 0.1)      % Staff works early in the morning
        )
    ;   % Case 3: Staff works all day (covers any operation)
        StaffStartH =< 0.1,
        StaffEndH >= 23.9
    ).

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
    (   vessel(VesselId, ArrivalH, DepartureH, _, _, _, _, _)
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
    (   vessel(VesselId, ArrivalH, DepartureH, _, _, _, _, _)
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
    ;   format(user_error, '[INFO] Running optimal scheduling algorithm (minimal window search)...~n', []),
        % Obter dia da semana para verificação de disponibilidade de staff
        parse_time(DateStr, Stamp),
        format_time(atom(DayNumStr), '%u', Stamp), % Get day number (1=Monday, 7=Sunday)
        atom_number(DayNumStr, DayNum),
        % Convert to 0-based (0=Sunday, 1=Monday, ..., 6=Saturday)
        (   DayNum =:= 7
        ->  DayIndex = 0  % Sunday
        ;   DayIndex is DayNum
        ),
        day_number_to_name(DayIndex, DayName),
        format(user_error, '[DEBUG] Date ~w is day number ~w (~w)~n', [DateStr, DayIndex, DayName]),
        
        % Coletar todos os vessels
        findall(vessel(V, Arr, Dep, UC, LC, UH, LH, Dock), vessel(V, Arr, Dep, UC, LC, UH, LH, Dock), Vessels),
        
        % Executar o novo scheduler que encontra a menor janela possível
        schedule_all_vessels(Vessels, DayName, Results),
        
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
        
        (   Tasks = []
        ->  (   ErrorMessages \= []
            ->  join_reasons(ErrorMessages, ErrorText),
                format(atom(Message), 'Unable to schedule vessels: ~w', [ErrorText])
            ;   Message = 'Algorithm could not find a viable schedule with the provided data.'
            ),
            append_message_notes(Message, Blockers, [], FinalMessage)
        ;   length(Tasks, TaskCount),
            
            % Calcular atrasos (vessels que começaram depois do ETD desejado)
            findall(DelayInfo, (
                member(Result, Results),
                Result = alloc(VId, _, _, _, _, StartH, _),
                vessel(VId, _, ETD, _, _, _, _, _),
                StartH > ETD,
                Delay is StartH - ETD,
                DelayInfo = VId-Delay
            ), DelayedVessels),
            length(DelayedVessels, DelayCount),
            
            (   ErrorMessages \= []
            ->  length(ErrorMessages, ErrorCount),
                format(atom(Base), 'Optimized plan with ~w operations (~w vessels not scheduled).',
                       [TaskCount, ErrorCount])
            ;   DelayCount > 0
            ->  format(atom(Base), 'Optimized plan with ~w operations (~w vessels scheduled with delays after desired departure).',
                       [TaskCount, DelayCount])
            ;   format(atom(Base), 'Optimized plan with ~w operations (minimal window for each vessel, all on time).',
                       [TaskCount])
            ),
            describe_optimal_changes(CurrentTasks, Tasks, ChangeSummary),
            append_message_notes(Base, Blockers, ErrorMessages, WarnedBase),
            (   ChangeSummary = ''
            ->  format(atom(FinalMessage), '~w', [WarnedBase])
            ;   format(atom(FinalMessage), '~w Changes: ~w.', [WarnedBase, ChangeSummary])
            )
        ),
        Message = FinalMessage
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
        metric_phrase(time, 'schedule times adjusted', Metrics, Text);
        metric_phrase(dock, 'docks reassigned', Metrics, Text);
        metric_phrase(crane, 'cranes reassigned', Metrics, Text);
        metric_phrase(staff, 'staff reassigned', Metrics, Text);
        metric_phrase(storage, 'storage areas changed', Metrics, Text);
        metric_phrase(added, 'operations added', Metrics, Text);
        metric_phrase(removed, 'operations removed', Metrics, Text)
    ), Parts),
    exclude(=( '' ), Parts, CleanParts),
    (   CleanParts = []
    ->  Summary = 'No changes from current plan'
    ;   atomic_list_concat(CleanParts, '; ', Summary)
    ).

metric_phrase(Field, Label, Metrics, Text) :-
    get_dict(Field, Metrics, Value),
    Value > 0,
    format(atom(Text), '~w ~w', [Value, Label]).
metric_phrase(_, _, _, '').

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
    
    Task = _{
        vesselId: VesselId,
        start: Start,
        end: End,
        dock: DockId,
        crane: CraneId,
        staff: [StaffId],
        storageArea: StorageLabel
    }.
% message(...) não gera Task, é apenas ignorado aqui
result_to_task(_DateStr, message(_Reason, _VesselId), _Task) :- fail.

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
% Store staff with qualifications and operational hours: available_staff(Id, Status, Qualifications, OperationalHours)
:- dynamic available_staff/4.
% Store crane with required qualifications and capacity: available_crane(Code, Status, RequiredQualifications, ContainersPerHour)
:- dynamic available_crane/4.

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
        % Filter to only include visits whose arrival is on the selected date
        length(JSON, TotalVisits),
        format(user_error, '[DEBUG] Processing ~w total visits from API~n', [TotalVisits]),
        forall(member(Visit, JSON), (
            (   get_dict(id, Visit, VId), get_dict(imoNumber, Visit, VImo)
            ->  format(user_error, '[DEBUG] Checking visit ID=~w, IMO=~w~n', [VId, VImo])
            ;   true
            ),
            (   approved_visit(Visit)
            ->  format(user_error, '[DEBUG] Visit ~w is approved, checking date...~n', [VId]),
                (   visit_on_date(Visit, DateStr)
                ->  format(user_error, '[DEBUG] Visit ~w matches date ~w, asserting...~n', [VId, DateStr]),
                    assertz(visit_record(Visit)),
                    (visit_to_vessel_fact(Visit, DateStr, Fact) -> assertz(Fact) ; true)
                ;   format(user_error, '[DEBUG] Visit ~w does NOT match date ~w~n', [VId, DateStr])
                )
            ;   format(user_error, '[DEBUG] Visit ~w is NOT approved~n', [VId])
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
        format(user_error, '[DEBUG] Visit arrival date ~w vs requested date ~w (comparison: ~w = ~w)~n', 
               [ArrivalDate, DateStr, ArrivalDate, DateAtom]),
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
              format(user_error, '[DEBUG] Cranes API returned status ~w, JSON: ~w~n', [Code, JSON]),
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
            format(user_error, '[DEBUG] Processing crane ~w: status=~w, rawQuals=~w, capacity=~w containers/hour~n', [CCode, CStatus, RQuals, ContainersPerHour]),
            (   CCode \= "",
                (CStatus = "Available" ; CStatus = "available" ; CStatus = "Active" ; CStatus = "active"),
                ContainersPerHour > 0
            ->  (   is_list(RQuals)
                ->  RequiredQuals = RQuals
                ;   RequiredQuals = []
                ),
                format(user_error, '[DEBUG] Storing crane ~w with RequiredQuals=~w, Capacity=~w~n', [CCode, RequiredQuals, ContainersPerHour]),
                assertz(available_crane(CCode, CStatus, RequiredQuals, ContainersPerHour))
            ;   format(user_error, '[DEBUG] Skipping crane ~w: status=~w, capacity=~w~n', [CCode, CStatus, ContainersPerHour])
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
    ->  (   format(user_error, '[DEBUG] Staff API returned ~w records~n', [JSON]),
            forall(member(Staff, JSON), (
                ( get_dict(id, Staff, SId) ; get_dict('Id', Staff, SId) ; SId = "" ),
                ( get_dict(status, Staff, SStatus) ; get_dict('Status', Staff, SStatus) ; SStatus = "" ),
                ( get_dict(qualifications, Staff, Quals) ; get_dict('Qualifications', Staff, Quals) ; Quals = [] ),
                format(user_error, '[DEBUG] Processing staff ~w: status=~w, quals=~w, rawStaff=~w~n', [SId, SStatus, Quals, Staff]),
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
                    format(user_error, '[DEBUG] Storing staff ~w with OpHours=~w~n', [SId, OpHours]),
                    % Store all active staff - filtering by day/hours happens later during scheduling
                    assertz(available_staff(SId, SStatus, StaffQuals, OpHours))
                ;   format(user_error, '[DEBUG] Skipping staff ~w: status=~w~n', [SId, SStatus])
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
    format(user_error, '[DEBUG] Extracting OpHours: DaysRaw=~w, StartRaw=~w, EndRaw=~w~n', [DaysRaw, StartRaw, EndRaw]),
    % Convert day enums to string names if needed
    (   is_list(DaysRaw)
    ->  maplist(day_to_string, DaysRaw, Days),
        format(user_error, '[DEBUG] Converted days: ~w~n', [Days])
    ;   Days = [],
        format(user_error, '[DEBUG] DaysRaw not a list, using empty~n', [])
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
    ;   TimeString = TimeStr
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
    ( get_dict(imoNumber, VisitDict, Imo)
    ; get_dict('ImoNumber', VisitDict, Imo)
    ; get_dict(imo_number, VisitDict, Imo)
    ; Imo = ""
    ),
    % Use visit ID as primary identifier to handle multiple visits for same vessel
    ( IdVal \= 0 -> format(atom(IdAtom), 'IMO ~w', [Imo]) ; IdAtom = Imo ).

visit_to_vessel_fact(VisitDict, DateStr, vessel(IdAtom, ArrivalH, DepartureH, UnloadContainers, LoadContainers, UnloadHours, LoadHours, AssignedDockId)) :-
    % extract fields with tolerant key names (try several common variants)
    visit_identifier(VisitDict, IdAtom),
    
    % Extrair doca pré-atribuída (sempre existe para vessel visits aprovados)
    ( get_dict(assignedDockId, VisitDict, DockId)
    ; get_dict('AssignedDockId', VisitDict, DockId)
    ; get_dict(assigned_dock_id, VisitDict, DockId)
    ; DockId = 0
    ),
    (   DockId > 0
    ->  format(atom(AssignedDockId), 'DOCK-~w', [DockId])
    ;   AssignedDockId = "DOCK-1"  % Fallback
    ),
    format(user_error, '[DEBUG] Vessel ~w assigned to dock ~w~n', [IdAtom, AssignedDockId]),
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

    % Extract cargo manifests and compute container counts
    ( get_dict(cargoManifests, VisitDict, Manifests)
    ; get_dict('CargoManifests', VisitDict, Manifests)
    ; get_dict(cargo_manifests, VisitDict, Manifests)
    ; Manifests = []
    ),
    compute_container_counts(Manifests, UnloadContainers, LoadContainers),
    
    % Compute operation hours based on default crane capacity (will be recalculated by scheduler with actual crane)
    DefaultCapacity = 30,
    UnloadHours is max(1, ceiling(UnloadContainers / DefaultCapacity)),
    LoadHours is max(1, ceiling(LoadContainers / DefaultCapacity)),
    
    format(user_error, '[DEBUG] Vessel ~w: UnloadContainers=~w, LoadContainers=~w, UnloadHours=~w, LoadHours=~w~n',
           [IdAtom, UnloadContainers, LoadContainers, UnloadHours, LoadHours]).

parse_datetime_to_stamp(Value, Stamp) :-
    % Value might be an atom/date-string or a dict value; convert to atom
    ( atomic(Value) -> Atom = Value ; Atom = Value ),
    % try parse_time directly; if fails, try common ISO variants
    ( catch(parse_time(Atom, Stamp), _, fail) -> true
    ; ( atom_concat(Atom, 'Z', AtomZ), catch(parse_time(AtomZ, Stamp), _, fail) )
    ).

% Compute container counts from cargo manifests (separate Unload and Load)
compute_container_counts(Manifests, UnloadContainers, LoadContainers) :-
    (   is_list(Manifests)
    ->  compute_containers_from_manifests(Manifests, 0, 0, UnloadContainers, LoadContainers)
    ;   UnloadContainers = 0, LoadContainers = 0
    ).

compute_containers_from_manifests([], UnloadAcc, LoadAcc, UnloadAcc, LoadAcc).
compute_containers_from_manifests([Manifest|Rest], UnloadAcc, LoadAcc, UnloadTotal, LoadTotal) :-
    % Extract manifest type (Unload=0, Load=1 in C# enum)
    ( get_dict(manifestType, Manifest, Type)
    ; get_dict('ManifestType', Manifest, Type)
    ; get_dict(manifest_type, Manifest, Type)
    ; Type = 0  % Default to Unload
    ),
    % Extract containers list
    ( get_dict(containers, Manifest, Containers)
    ; get_dict('Containers', Manifest, Containers)
    ; Containers = []
    ),
    (   is_list(Containers)
    ->  length(Containers, Count)
    ;   Count = 0
    ),
    % Add to appropriate accumulator based on type
    (   (Type = 0 ; Type = 'Unload' ; Type = unload)
    ->  UnloadNext is UnloadAcc + Count,
        LoadNext = LoadAcc
    ;   (Type = 1 ; Type = 'Load' ; Type = load)
    ->  LoadNext is LoadAcc + Count,
        UnloadNext = UnloadAcc
    ;   UnloadNext = UnloadAcc,
        LoadNext = LoadAcc
    ),
    compute_containers_from_manifests(Rest, UnloadNext, LoadNext, UnloadTotal, LoadTotal).

% ---------------------- end Web API integration ----------------------

% End of file
