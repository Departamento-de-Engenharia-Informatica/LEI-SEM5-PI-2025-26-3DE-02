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

% Allow all origins (development convenience; tighten for production)
:- set_setting(http:cors, [*]).

% Load the scheduler algorithm (assumes this file is available in the repo)
% Try to consult the file from the sibling Backend/PrologConnector folder; if missing, warn and continue
:- (   Path = '../PrologConnector/src/Interop/scheduler.pl',
       exists_file(Path)
    -> consult(Path)
    ;  format(user_error, 'Warning: scheduler.pl not found at ~w~n', [Path])
   ).

% HTTP handlers
:- http_handler(root(schedule), handle_schedule, []).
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
        handle_schedule_impl(Request),
        Error,
        (   format(user_error, '[ERROR] Unhandled exception: ~w~n', [Error]),
            reply_json(_{status: "error", message: "Internal server error. Check logs for details."},
                       [status(500)])
        )
    ).

handle_schedule_impl(Request) :-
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
    retractall(available_storage(_)),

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

    % Check if we have enough data to schedule
    (   VesselCount > 0
    ->  (   % Run the scheduling algorithm (US 3.4.2: minimize delays)
            format(user_error, '[INFO] Running optimal scheduling algorithm...~n', []),
            (   find_optimal_schedule(SeqTriplets, MinDelay)
            ->  format(user_error, '[INFO] Optimal schedule found with total delay: ~w~n', [MinDelay])
            ;   SeqTriplets = [], MinDelay = 0,
                format(user_error, '[WARN] No optimal schedule found~n', [])
            ),

            % Assign resources (dock, crane, staff, storage) to each operation
            findall(Task, (
                member(Triplet, SeqTriplets),
                triplet_to_task_with_resources(DateStr, Triplet, Task)
            ), Tasks),

            % Build response message
            length(Tasks, TaskCount),
            format(atom(MsgBase), 'Scheduling computed using Prolog optimal algorithm (vessels=~w, totalDelay=~w, docks=~w, cranes=~w, staff=~w, storage=~w)',
                   [TaskCount, MinDelay, DockCount, CraneCount, StaffCount, StorageCount]),
            % Determine if any fallback/mock data was used and include marker
            findall(S, fallback_used(S), Fallbacks),
            sort(Fallbacks, UniqueFallbacks),
            (   UniqueFallbacks \= []
            ->  atomic_list_concat(UniqueFallbacks, ', ', SrcStr),
                format(atom(Msg), '~w (NOTE: some data are fallback/mock: ~w)', [MsgBase, SrcStr]),
                Reply = _{ status: "ok", message: Msg, result: Tasks, mockData: true, mockSources: UniqueFallbacks }
            ;   Msg = MsgBase,
                Reply = _{ status: "ok", message: Msg, result: Tasks, mockData: false, mockSources: [] }
            )
        )
    ;   % No vessels to schedule
        Reply = _{
            status: "ok",
            message: "No approved vessels found for the specified date. Nothing to schedule.",
            result: []
        }
    ),
    reply_json(Reply),
    % Cleanup any forwarded auth header and fallback markers for this request
    retractall(forwarded_auth(_)),
    retractall(fallback_used(_)).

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
    
    % Select storage area
    (   available_storage(StorageId)
    ->  true
    ;   StorageId = "SA-01"  % fallback
    ),
    
    Task = _{
        vesselId: V,
        start: Start,
        end: End,
        dock: DockId,
        crane: CraneCode,
        staff: AssignedStaff,
        storageArea: StorageId
    }.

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
    ->  % For each visit, map and assert a vessel/5 fact
        forall(member(Visit, JSON), (visit_to_vessel_fact(Visit, DateStr, Fact) -> assertz(Fact) ; true))
    ;   % Fallback: use sample data
        format(user_error, '[INFO] Using fallback vessel data (API returned empty or failed)~n', []),
        assertz(fallback_used(vessels)),
        assertz(vessel("va", 6, 63, 10, 16)),
        assertz(vessel("vb", 23, 50, 9, 7)),
        assertz(vessel("vc", 8, 40, 5, 12))
    ),
    findall(_, vessel(_,_,_,_,_), AllVessels),
    length(AllVessels, Count).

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

% Fetch storage areas and assert available_storage/1 facts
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
            format(atom(StorageId), 'SA-~w', [SAId]),
            assertz(available_storage(StorageId))
        ))
    ;   % Fallback: use sample storage areas
        format(user_error, '[INFO] Using fallback storage data~n', []),
        assertz(fallback_used(storage)),
        assertz(available_storage("SA-1")),
        assertz(available_storage("SA-2")),
        assertz(available_storage("SA-3"))
    ),
    findall(_, available_storage(_), AllStorage),
    length(AllStorage, Count).

visit_to_vessel_fact(VisitDict, DateStr, vessel(IdAtom, ArrivalH, DepartureH, Unload, Load)) :-
    % extract fields with tolerant key names (try several common variants)
    ( get_dict(imoNumber, VisitDict, Imo)
    ; get_dict('ImoNumber', VisitDict, Imo)
    ; get_dict(imo_number, VisitDict, Imo)
    ; Imo = ""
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
    ( get_dict(id, VisitDict, IdVal)
    ; get_dict('Id', VisitDict, IdVal)
    ; get_dict('ID', VisitDict, IdVal)
    ; IdVal = 0
    ),
    ( Imo \= "" -> IdAtom = Imo ; format(atom(IdAtom), 'vessel-~w', [IdVal]) ),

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
