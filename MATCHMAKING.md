# Philippines pilot · Can match history make open play fairer?

## Recommendation

Test history-assisted pairings with queue organisers in one Metro Manila court cluster. The strongest current signal is frustration with inconsistent levels. Market size, willingness to pay and predictive accuracy remain unknown.

## What we know

- Players report being classified differently at different queues and describe how self-assessment can lead to uneven games. These are anecdotes from a self-selected community. [Self-rating discussion](https://www.reddit.com/r/badmintonph/comments/1lxy3bp/) and [level mismatch](https://www.reddit.com/r/badmintonph/comments/1vx9jgc/badminton_levels/).
- A player describes getting fewer games than people who arrived later. Treat waiting time as part of fairness. [Queueing discussion](https://www.reddit.com/r/badmintonph/comments/1oiaov9/).
- [PaQueueKa](https://paqueueka.info/features) markets rotation based on skill, partner variety and games played. [ShuttleFlow](https://shuttleflow.ph/how-it-works) publishes ranking eligibility and repeat-opponent rules. These show competing supply. Neither measures unmet demand.
- Federation rankings cover sanctioned tournaments. Keep the recreational estimate clearly labelled as a ShuttleRank rating. [Philippine Badminton Association](https://www.pbad.org.ph/rankings).

## How the prototype works

Each fictional player starts at 1,500. A win-rate adjustment shrinks toward zero for short histories. The signed-in account uses a provisional sample rating. For that player and the first three attendees, compare all three doubles splits and choose the smallest difference in team-average ratings. A two-point gap here means two rating points, never a prediction of a 21–19 game. No model has been trained or validated. The local feedback control records perceived balance without changing ratings.

## Six-week validation plan

1. Recruit five organisers across at least two venues. Get consent to use pseudonymous scores and optional private feedback. Include solo beginners and regular players. Allow casual play without a public rating.
2. During weeks one and two, observe normal pairings. Record arrival, time to court, games per hour, partner repeats, level, score format and individually confirmed results. Ask organisers which constraints matter most.
3. In weeks three through six, alternate randomly assigned sessions between usual organiser matching and assisted matching at comparable times. Keep queue selection the same. Propose the team split for the same four eligible players. Allow overrides and record reasons.
4. Primary outcome is the share of games where at least three players report a balanced game. Report response rates and results by experience level. Also compare score margins within each format, longest waits, games per hour, overrides and 30-day return after follow-up. Use session-level uncertainty intervals.
5. Separately test predictive accuracy on later games using only earlier results. Compare against self-reported levels and a 50% baseline. Evaluate calibration and Brier score, including unfamiliar partners and cross-venue players. A balanced match should be difficult to predict. Do not use winner accuracy alone as a success metric.
6. Test willingness to pay with real renewal offers. Continue if organisers reuse the tool and balance improves without materially longer waits. Agree on thresholds and minimum sample size before the pilot. Keep results provisional when the sample is too small.
