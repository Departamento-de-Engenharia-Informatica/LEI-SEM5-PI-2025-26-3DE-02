% =============================================================================
% Genetic Algorithm for Vessel Sequencing on a Single Dock with Multiple Cranes
% -----------------------------------------------------------------------------
% Refactored for US 4.3.1 (Sprint C)
% - Domain adapted from generic tasks to vessels (navios)
% - Processing start depends on Max(Arrival, DockFreeTime)
% - Processing duration scales by number of available cranes
% - Fitness minimizes total weighted delay (actual departure - desired)
% - Added elitism, random pairing before crossover, and time/stagnation stop
% - Example entry point: run_scheduler/0
% =============================================================================

:- use_module(library(lists)).
:- use_module(library(random)).

:- dynamic generations/1.
:- dynamic population/1.
:- dynamic prob_crossover/1.
:- dynamic prob_mutation/1.
:- dynamic num_cranes/1.
:- dynamic time_limit_seconds/1.
:- dynamic multi_crane_mode/1.
:- dynamic stagnation_limit/1.

% navio(Id, ArrivalHour, DesiredDepartureHour, PriorityWeight, BaseOperationHours).
:- dynamic navio/5.

% ---------------------------- Parameter Helpers ----------------------------

set_generations(N)        :- retractall(generations(_)),       asserta(generations(N)).
set_population(N)         :- retractall(population(_)),        asserta(population(N)).
set_prob_crossover(Pct)   :- PC is Pct/100, retractall(prob_crossover(_)), asserta(prob_crossover(PC)).
set_prob_mutation(Pct)    :- PM is Pct/100, retractall(prob_mutation(_)),  asserta(prob_mutation(PM)).
set_num_cranes(N)         :- N < 1, !, retractall(num_cranes(_)), asserta(num_cranes(1)).
set_num_cranes(N)         :- retractall(num_cranes(_)), asserta(num_cranes(N)).
set_time_limit_seconds(S) :- retractall(time_limit_seconds(_)),asserta(time_limit_seconds(S)).
set_stagnation_limit(G)   :- retractall(stagnation_limit(_)),  asserta(stagnation_limit(G)).
set_multi_crane_mode(Mode) :- 
    retractall(multi_crane_mode(_)), 
    asserta(multi_crane_mode(Mode)).

ensure_defaults :-
	ensure_generations,
	ensure_population,
	ensure_prob_crossover,
	ensure_prob_mutation,
	ensure_num_cranes,
	ensure_time_limit,
	ensure_stagnation_limit,
	ensure_multi_crane_mode.

ensure_generations :- generations(_), !.
ensure_generations :- set_generations(50).

ensure_population :- population(_), !.
ensure_population :- set_population(30).

ensure_prob_crossover :- prob_crossover(_), !.
ensure_prob_crossover :- set_prob_crossover(80).

ensure_prob_mutation :- prob_mutation(_), !.
ensure_prob_mutation :- set_prob_mutation(5).

ensure_num_cranes :- num_cranes(_), !.
ensure_num_cranes :- set_num_cranes(1).

ensure_time_limit :- time_limit_seconds(_), !.
ensure_time_limit :- set_time_limit_seconds(5).

ensure_stagnation_limit :- stagnation_limit(_), !.
ensure_stagnation_limit :- set_stagnation_limit(10).

ensure_multi_crane_mode :- 
    multi_crane_mode(_), 
    !.
ensure_multi_crane_mode :- 
    set_multi_crane_mode(false).

% ---------------------------- GA Entry Points ------------------------------

run_scheduler :-
	% Example data (hours since midnight). Adjust or assert your own navio/5 facts.
	retractall(navio(_,_,_,_,_)),
	asserta(navio(n1, 1,  6, 1, 6)),
	asserta(navio(n2, 2, 10, 2, 8)),
	asserta(navio(n3, 5, 12, 3, 10)),
	% Example configuration
	set_generations(80),
	set_population(40),
	set_prob_crossover(85),
	set_prob_mutation(6),
	set_num_cranes(2),
	set_time_limit_seconds(5),
	set_stagnation_limit(15),
	generate.

generate :-
	ensure_defaults,
	navios_count(NNavios),
	NNavios > 0,
	generate_population(Pop),
	evaluate_population(Pop, PopValue),
	order_population(PopValue, PopOrd),
	generations(MaxG),
	time_limit_seconds(TL),
	get_time(Start),
	best_of_population(PopOrd, BestInd, BestVal),
	format('Initial best (~2f): ~w~n', [BestVal, BestInd]),
	generate_generation(0, MaxG, Start, TL, 0, PopOrd, BestInd, BestVal, FinalPop, FinalBestInd, FinalBestVal),
	format('Final best (~2f): ~w~n', [FinalBestVal, FinalBestInd]),
	format('Final population: ~w~n', [FinalPop]).

% Compute best sequence/value without printing (for API integration)
run_genetic_best(BestSeq, BestVal) :-
	ensure_defaults,
	navios_count(NNavios),
	NNavios > 0,
	generate_population(Pop),
	evaluate_population(Pop, PopValue),
	order_population(PopValue, PopOrd),
	generations(MaxG),
	time_limit_seconds(TL),
	get_time(Start),
	best_of_population(PopOrd, BestInd0, BestVal0),
	generate_generation(0, MaxG, Start, TL, 0, PopOrd, BestInd0, BestVal0, _FinalPop, BestSeq, BestVal).

% Build allocations (alloc/7 or alloc_delayed/8) from a best sequence
sequence_allocations(Seq, Allocations) :- sequence_allocations(Seq, 0, Allocations).

sequence_allocations([], _, []).
sequence_allocations([V|Rest], Current, [Alloc|RestAllocs]) :-
	navio(V, Arrival, DesiredDep, _Priority, BaseOp),
	% Use BaseOp hours for duration calculation
	multi_crane_mode(MultiCrane),
	calculate_duration_for_vessel(BaseOp, MultiCrane, Duration),
	get_crane_assignment(MultiCrane, CraneIds, NumCranes),
	format(user_error, '[GA] Vessel ~w: ~w cranes, duration ~2fh (multi-crane: ~w)~n', [V, NumCranes, Duration, MultiCrane]),
	Start is max(Arrival, Current),
	End is Start + Duration,
	dock_for_vessel(V, DockId),
	schedule_result(V, DockId, CraneIds, NumCranes, Start, End, DesiredDep, Alloc),
	sequence_allocations(Rest, End, RestAllocs).

dock_for_vessel(V, Dock) :- vessel(V, _, _, _, _, _, _, Dock), !.
dock_for_vessel(_, 'DOCK-DEFAULT').

% Calculate duration for vessel based on BaseOp hours
% Single crane mode - use full BaseOp hours
calculate_duration_for_vessel(BaseOp, false, Duration) :-
	Duration is max(1, BaseOp),
	!.

% Multi-crane mode - reduce duration based on number of available cranes
calculate_duration_for_vessel(BaseOp, true, Duration) :-
	num_cranes(AvailCount),
	AvailCount >= 2,
	!,
	NumCranes is min(AvailCount, 4),
	% Duration is reduced proportionally to number of cranes (up to 4x faster)
	RawDuration is BaseOp / NumCranes,
	Duration is max(0.25, RawDuration).

% Multi-crane fallback - not enough cranes, use single crane duration
calculate_duration_for_vessel(BaseOp, true, Duration) :-
	Duration is max(1, BaseOp).

% Get crane assignment based on multi-crane mode
get_crane_assignment(false, ['GA-CRANE'], 1) :- !.
get_crane_assignment(true, CraneIds, NumCranes) :-
	num_cranes(AvailCount),
	AvailCount >= 2,
	!,
	NumCranes is min(AvailCount, 4),
	create_placeholder_crane_ids(NumCranes, CraneIds).
get_crane_assignment(true, ['GA-CRANE'], 1).

% Helper: create placeholder crane IDs for evaluation phase
create_placeholder_crane_ids(0, []) :- !.
create_placeholder_crane_ids(N, [CraneId|Rest]) :-
	N > 0,
	format(atom(CraneId), 'GA-CRANE-~w', [N]),
	N1 is N - 1,
	create_placeholder_crane_ids(N1, Rest).

% Helper: Get crane capacity from first available crane
get_crane_capacity_for_calculation(Capacity) :-
	available_crane(_, _, _, Capacity),
	!.
get_crane_capacity_for_calculation(20).

% Helper: take first N elements from list
take_first_n(_, 0, []) :- !.
take_first_n([], _, []) :- !.
take_first_n([H|T], N, [H|Rest]) :-
	N > 0,
	N1 is N - 1,
	take_first_n(T, N1, Rest).

% Helper: sum capacities of first N cranes
sum_crane_capacities_from_list([], _, 0).
sum_crane_capacities_from_list(_, 0, 0) :- !.
sum_crane_capacities_from_list([crane(_, Cap)|Rest], N, Total) :-
	N > 0,
	N1 is N - 1,
	sum_crane_capacities_from_list(Rest, N1, RestTotal),
	Total is Cap + RestTotal.

% Create schedule result with crane information - on time
schedule_result(V, Dock, CraneIds, NumCranes, Start, End, DesiredDep, alloc(V, Dock, CraneOutput, 'GA-STAFF', 'STORAGE-DEFAULT', Start, End)) :-
	End =< DesiredDep,
	format_crane_output(CraneIds, NumCranes, CraneOutput),
	!.

% Create delayed result - multi-crane
schedule_result(V, Dock, CraneIds, NumCranes, Start, End, _DesiredDep, alloc_delayed(V, Dock, CraneOutput, 'GA-STAFF', 'STORAGE-DEFAULT', Start, End, DelayMsg)) :-
	NumCranes > 1,
	format_crane_output(CraneIds, NumCranes, CraneOutput),
	format(atom(DelayMsg), 'Delay due to dock queue (using ~w cranes).', [NumCranes]),
	!.

% Create delayed result - single crane
schedule_result(V, Dock, CraneIds, NumCranes, Start, End, _DesiredDep, alloc_delayed(V, Dock, CraneOutput, 'GA-STAFF', 'STORAGE-DEFAULT', Start, End, 'Delay due to dock queue.')) :-
	format_crane_output(CraneIds, NumCranes, CraneOutput).

% Format crane output: use list if multiple cranes, single ID if one crane
format_crane_output([SingleCrane], 1, SingleCrane) :- !.
format_crane_output(CraneIds, _, CraneIds).

% ---------------------------- Population Setup -----------------------------

navios_count(N) :- findall(Id, navio(Id,_,_,_,_), L), length(L, N).

generate_population(Pop) :-
	population(PopSize),
	navios_count(NumN),
	NumN > 0,
	findall(Id, navio(Id,_,_,_,_), NaviosList),
	generate_population(PopSize, NaviosList, NumN, Pop).

generate_population(0,_,_,[]) :- !.
generate_population(PopSize, NaviosList, NumN, [Ind|Rest]) :-
	PopSize1 is PopSize - 1,
	generate_population(PopSize1, NaviosList, NumN, Rest),
	generate_individual(NaviosList, NumN, Ind).

generate_individual([G], 1, [G]) :- !.
generate_individual(NaviosList, NumN, [G|Rest]) :-
	NumTemp is NumN + 1,
	random(1, NumTemp, N),
	remove(N, NaviosList, G, NewList),
	NumT1 is NumN - 1,
	generate_individual(NewList, NumT1, Rest).

remove(1, [G|Rest], G, Rest).
remove(N, [G1|Rest], G, [G1|Rest1]) :-
	N1 is N - 1,
	remove(N1, Rest, G, Rest1).

% ------------------------------ Evaluation ---------------------------------

evaluate_population([], []).
evaluate_population([Ind|Rest], [Ind*V|Rest1]) :-
	evaluate(Ind, V),
	evaluate_population(Rest, Rest1).

% Start time for a vessel is max(Arrival, current dock availability).
% Duration scales with available cranes; delay is weighted by vessel priority.
evaluate(Seq, V) :- evaluate(Seq, 0, V).

evaluate([], _, 0).
evaluate([NavioId|Rest], CurrentTime, V) :-
	navio(NavioId, Arrival, DesiredDep, Priority, BaseOp),
	% Use BaseOp hours directly for duration
	multi_crane_mode(MultiCrane),
	calculate_duration_for_vessel(BaseOp, MultiCrane, Duration),
	Start is max(Arrival, CurrentTime),
	End is Start + Duration,
	Delay is max(0, End - DesiredDep),
	WeightedDelay is Delay * Priority,
	evaluate(Rest, End, VRest),
	V is WeightedDelay + VRest.


% --------------------------- Ordering & Sorting ----------------------------

order_population(PopValue, PopValueOrd) :- bsort(PopValue, PopValueOrd).

bsort([X],[X]) :- !.
bsort([X|Xs], Ys) :- bsort(Xs, Zs), bchange([X|Zs], Ys).

bchange([X],[X]) :- !.
bchange([X*VX, Y*VY|L1], [Y*VY|L2]) :- VX > VY, !, bchange([X*VX|L1], L2).
bchange([X|L1], [X|L2]) :- bchange(L1, L2).

best_of_population([Ind*V|_], Ind, V).

% ---------------------- Generation (with improvements) ---------------------

generate_generation(G, G, _, _, _, Pop, BestInd, BestVal, Pop, BestInd, BestVal) :- !.
generate_generation(_N, _, Start, TL, _, Pop, BestInd, BestVal, Pop, BestInd, BestVal) :-
	get_time(Now),
	Elapsed is Now - Start,
	Elapsed >= TL,
	format(user_error, 'Stopping early due to time limit (~2f s).~n', [Elapsed]), !.
generate_generation(_, _, _, _, StagLimit, Pop, BestInd, BestVal, Pop, BestInd, BestVal) :-
	stagnation_limit(L),
	StagLimit >= L,
	format(user_error, 'Stopping early due to stagnation (no improvement for ~w generations).~n', [L]), !.
generate_generation(N, MaxG, Start, TL, Stag, Pop, BestInd, BestVal, FinalPop, FinalBestInd, FinalBestVal) :-
	random_permutation(Pop, Shuffled),
	crossover(Shuffled, NPop1),
	mutation(NPop1, NPop),
	evaluate_population(NPop, NPopValue),
	order_population(NPopValue, NPopOrd0),
	ensure_elitism(BestInd, BestVal, NPopOrd0, NPopOrd),
	best_of_population(NPopOrd, NewBestInd, NewBestVal),
	maybe_improve(Stag, BestInd, BestVal, NewBestInd, NewBestVal, NewStag, NextBestInd, NextBestVal),
	N1 is N + 1,
	generate_generation(N1, MaxG, Start, TL, NewStag, NPopOrd, NextBestInd, NextBestVal, FinalPop, FinalBestInd, FinalBestVal).

maybe_improve(_, _BestInd, BestVal, NewBestInd, NewBestVal, 0, NewBestInd, NewBestVal) :-
	NewBestVal < BestVal,
	format(user_error, 'Gen improved: ~2f -> ~2f~n', [BestVal, NewBestVal]),
	!.
maybe_improve(Stag, BestInd, BestVal, _NewBestInd, _NewBestVal, NewStag, BestInd, BestVal) :-
	NewStag is Stag + 1.

% Elitism: guarantee the previous best survives into the next generation.
ensure_elitism(BestInd, BestVal, Pop, Pop) :- member(BestInd*BestVal, Pop), !.
ensure_elitism(BestInd, BestVal, Pop, PopElite) :-
	append(Front, [_Worst], Pop),             % drop worst (last) to keep population size
	append(Front, [BestInd*BestVal], Tmp),
	order_population(Tmp, PopElite).

% ------------------------------ Crossover ----------------------------------

generate_crossover_points(P1, P2) :- generate_crossover_points1(P1, P2).

generate_crossover_points1(P1, P2) :-
	navios_count(N),
	NTemp is N + 1,
	random(1, NTemp, P11),
	random(1, NTemp, P21),
	P11 =\= P21,
	P11 < P21,
	!,
	P1 = P11,
	P2 = P21.
generate_crossover_points1(P1, P2) :-
	navios_count(N),
	NTemp is N + 1,
	random(1, NTemp, P11),
	random(1, NTemp, P21),
	P11 =\= P21,
	P11 >= P21,
	!,
	P1 = P21,
	P2 = P11.
generate_crossover_points1(P1, P2) :- generate_crossover_points1(P1, P2).

crossover([], []).
crossover([Ind*_], [Ind]).
crossover([Ind1*_, Ind2*_|Rest], [NInd1, NInd2|Rest1]) :-
	generate_crossover_points(P1, P2),
	prob_crossover(Pcruz), random(0.0, 1.0, Pc),
	apply_crossover(Pc, Pcruz, Ind1, Ind2, P1, P2, NInd1, NInd2),
	crossover(Rest, Rest1).

apply_crossover(Pc, Pcruz, Ind1, Ind2, P1, P2, NInd1, NInd2) :-
	Pc =< Pcruz,
	cross(Ind1, Ind2, P1, P2, NInd1),
	cross(Ind2, Ind1, P1, P2, NInd2),
	!.
apply_crossover(_, _, Ind1, Ind2, _, _, Ind1, Ind2).

fillh([], []).
fillh([_|R1], [h|R2]) :- fillh(R1, R2).

sublist(L1, I1, I2, L) :- I1 < I2, !, sublist1(L1, I1, I2, L).
sublist(L1, I1, I2, L) :- sublist1(L1, I2, I1, L).

sublist1([X|R1], 1, 1, [X|H]) :- !, fillh(R1, H).
sublist1([X|R1], 1, N2, [X|R2]) :- !, N3 is N2 - 1, sublist1(R1, 1, N3, R2).
sublist1([_|R1], N1, N2, [h|R2]) :- N3 is N1 - 1, N4 is N2 - 1, sublist1(R1, N3, N4, R2).

rotate_right(L, K, L1) :- navios_count(N), T is N - K, rr(T, L, L1).

rr(0, L, L) :- !.
rr(N, [X|R], R2) :- N1 is N - 1, append(R, [X], R1), rr(N1, R1, R2).

remove([], _, []) :- !.
remove([X|R1], L, [X|R2]) :- \+ member(X, L), !, remove(R1, L, R2).
remove([_|R1], L, R2) :- remove(R1, L, R2).

insert([], L, _, L) :- !.
insert([X|R], L, N, L2) :-
	navios_count(T),
	N > T,
	N1 is N mod T,
	insert1(X, N1, L, L1),
	N2 is N + 1,
	insert(R, L1, N2, L2).
insert([X|R], L, N, L2) :-
	navios_count(T),
	N =< T,
	insert1(X, N, L, L1),
	N2 is N + 1,
	insert(R, L1, N2, L2).

insert1(X, 1, L, [X|L]) :- !.
insert1(X, N, [Y|L], [Y|L1]) :- N1 is N - 1, insert1(X, N1, L, L1).

cross(Ind1, Ind2, P1, P2, NInd11) :-
	sublist(Ind1, P1, P2, Sub1),
	navios_count(NumT),
	R is NumT - P2,
	rotate_right(Ind2, R, Ind21),
	remove(Ind21, Sub1, Sub2),
	P3 is P2 + 1,
	insert(Sub2, Sub1, P3, NInd1),
	removeh(NInd1, NInd11).

removeh([], []).
removeh([h|R1], R2) :- !, removeh(R1, R2).
removeh([X|R1], [X|R2]) :- removeh(R1, R2).

% ------------------------------- Mutation ----------------------------------

mutation([], []).
mutation([Ind|Rest], [NInd|Rest1]) :-
	prob_mutation(Pmut),
	random(0.0, 1.0, Pm),
	apply_mutation(Pm, Pmut, Ind, NInd),
	mutation(Rest, Rest1).

apply_mutation(Pm, Pmut, Ind, NInd) :-
	Pm < Pmut,
	mutacao1(Ind, NInd),
	!.
apply_mutation(_, _, Ind, Ind).

mutacao1(Ind, NInd) :- generate_crossover_points(P1, P2), mutacao22(Ind, P1, P2, NInd).

mutacao22([G1|Ind], 1, P2, [G2|NInd]) :- !, P21 is P2 - 1, mutacao23(G1, P21, Ind, G2, NInd).
mutacao22([G|Ind], P1, P2, [G|NInd]) :- P11 is P1 - 1, P21 is P2 - 1, mutacao22(Ind, P11, P21, NInd).

mutacao23(G1, 1, [G2|Ind], G2, [G1|Ind]) :- !.
mutacao23(G1, P, [G|Ind], G2, [G|NInd]) :- P1 is P - 1, mutacao23(G1, P1, Ind, G2, NInd).
