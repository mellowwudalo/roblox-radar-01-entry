# Undervisited Radar — entry

An offline program for the make.fun bounty "Undervisited Radar: Rank the
Next Roblox Breakout".

`main.ts` (Node 22, standard library only) reads each snapshot at
`/input/<id>.in` and writes a ranked shortlist of at most 10 game ids to
`/output/<id>.out`: the games under 25,000 total visits judged most likely
to reach 100,000 visits within the 30 days after the snapshot, likeliest
first. An empty list is emitted when the snapshot's market-wide trend says
the week is dead.

The model is two bagged gradient-boosting ensembles (depth-2 trees) over
per-game trajectory and quality features — recent visit levels, growth
slopes, spike/ignition shape, favorites and session quality — plus
snapshot-level market-climate features. They were fitted offline on the
public practice snapshots and are embedded in `main.ts` as constants. The
averaged breakout probabilities are ranked, and the list length adapts to
the expected number of breakouts. The program is fully deterministic:
repeated runs produce byte-identical output.
