# Undervisited Radar — entry

An offline program for the make.fun bounty "Undervisited Radar: Rank the
Next Roblox Breakout".

`main.ts` (Node 22, standard library only) reads each snapshot at
`/input/<id>.in` and writes a ranked shortlist of at most 10 game ids to
`/output/<id>.out`: the games under 25,000 total visits judged most likely
to reach 100,000 visits within the 30 days after the snapshot, likeliest
first. An empty list is emitted when nothing looks likely to break out.

The model projects each eligible game's daily-visit trajectory 30 days
forward and ranks by the projected outcome; the build is fully
deterministic, so repeated runs produce byte-identical output.
