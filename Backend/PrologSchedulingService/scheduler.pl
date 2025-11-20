% Integrative Project of the 5th Semester of LEI-ISEP
% Scheduling Vessels Unload/Load - Optimal Algorithm Module
%
% This module finds the optimal sequence of vessels to service to minimize total departure delay.
% It is designed to be called from an external application (e.g., .NET Backend).
% The 'vessel/7' facts are expected to be asserted dynamically by the calling application.
% vessel/7: (VesselId, ArrivalH, DesiredDepartureH, UnloadContainers, LoadContainers, UnloadHours, LoadHours)

:- use_module(library(lists)).

:- dynamic vessel/7.
:- dynamic shortest_delay/2.

sequence_temporization(LV, SeqTriplets) :-
    sequence_temporization_acc(0, LV, SeqTriplets).

sequence_temporization_acc(_, [], []).
sequence_temporization_acc(EndPrevSeq, [V|LV], [(V, TInUnload, TEndLoad)|SeqTriplets]) :-
    vessel(V, TIn, _, _, _, TUnload, TLoad),
    ( (TIn > EndPrevSeq, !, TInUnload is TIn) ; TInUnload is EndPrevSeq + 1),
    TEndLoad is TInUnload + TUnload + TLoad - 1,
    sequence_temporization_acc(TEndLoad, LV, SeqTriplets).

sum_delays([], 0).
sum_delays([(V, _, TEndLoad)|LV], S) :-
    vessel(V, _, TDep, _, _, _, _),
    TPossibleDep is TEndLoad + 1,
    ( (TPossibleDep > TDep, !, SV is TPossibleDep - TDep) ; SV is 0),
    sum_delays(LV, SLV),
    S is SV + SLV.

compare_and_update_shortest(SeqTriplets, S) :-
    shortest_delay(_, SLower),
    ( (S < SLower, !, retract(shortest_delay(_, _)), asserta(shortest_delay(SeqTriplets, S))) ; true).

% The first clause uses anonymous variables to avoid singleton-variable warnings
find_optimal_schedule(_, _) :-
    asserta(shortest_delay(_, 100000)),
    findall(V, vessel(V, _, _, _, _, _, _), LV),
    permutation(LV, SeqV),
    sequence_temporization(SeqV, SeqTriplets),
    sum_delays(SeqTriplets, S),
    compare_and_update_shortest(SeqTriplets, S),
    fail.

find_optimal_schedule(OptimalSequence, MinDelay) :-
    retract(shortest_delay(OptimalSequence, MinDelay)).