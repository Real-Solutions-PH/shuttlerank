# ShuttleRank · What people need to see

## Who we are designing for

A solo newcomer wants to know if they can participate without a partner or an established rating. A returning player wants enough games with compatible partners for the time and money they spend. A host needs reliable attendance and a workable rotation. These are working segments for a Metro Manila pilot.

This is a design brief and validation plan, not a feature inventory. A discussion is a signal about a problem. A listing shows what a host communicates. Neither establishes the percentage of people who want a particular interface. Proposed fields without evidence are explicitly marked for testing.

## Evidence key

- **A · Cost and play time.** [Players comparing fees, waits and games per session](https://www.reddit.com/r/badmintonph/comments/1ne5ucl/meron_pa_bang_mura_na_queuing_450_5_games/). A low headline price can hide entry charges or a long wait.
- **B · Skill and inclusion.** [Beginner concerns](https://www.reddit.com/r/badmintonph/comments/1jjbz66/a_little_rant_about_queueing_groups_that_accepts/) and [different level labels across groups](https://www.reddit.com/r/badmintonph/comments/1lxy3bp/). Explain how partners rotate and how skill is assessed.
- **C · Venue conditions.** [Court value](https://www.reddit.com/r/badmintonph/comments/1sophws/what_makes_a_badminton_court_worth_it_for_you/) and [court quality](https://www.reddit.com/r/badmintonph/comments/1o218s6). Players mention surface, lighting, heat, parking, showers and access.
- **D · Host practice.** [Separate fees and estimated games](https://discover.reclub.co/meet/YPDXYM), [inclusive price and cancellation](https://discover.reclub.co/meet/CFTT9D) and [late-night open play](https://discover.reclub.co/meet/3Z1S0R). Never infer a guarantee from a host estimate.
- **E · Queue fairness.** [Waiting time and unequal turns](https://www.reddit.com/r/badmintonph/comments/1oiaov9/). A fair match can still be a poor session if someone hardly plays.
- **Test** means a proposed interaction or unverified need. Collect evidence before committing engineering effort.

## Screen and component priorities

Read each row left to right. Lead with the answer needed to decide. Put supporting evidence within one tap. Keep the action close to its consequences.

| Page and component | Player or host question | Show first | Offer next | Basis |
|---|---|---|---|---|
| Map · pin | Can I play near here? | Venue rate per hour and availability | Tap for venue and timestamp of last update | A, Test |
| Map · drawer | Which venue works for me? | City, availability, rating count and hourly rate | Price and availability filters, collapse to pan | A, C |
| Court · summary | Is it worth the trip? | Location, fee, floor and ventilation | Lighting, changing facilities, transport and parking | C |
| Court · schedule | Can I join a game here? | Day, start, fee per player, level and spaces | Session rules or schedule a new event | A, B, D |
| Court · leaderboard | Who plays here often? | Player, visits, games and rating with period | Open a record to see evidence | Test |
| Court · reviews | What is it really like? | Average, sample size and specific observations | Write or change one review | C, Test |
| Events · list | Which game fits my budget and time? | Earliest first, time, venue, cost and spots | Level, solo policy, ranked status | A, B, D |
| Groups · directory | Can I return regularly? | Area, session cadence and accepted levels | Join and see the next game | B, Test |
| Finder · filters | Can I come alone? | Solo eligibility, skill and casual versus rated | Count of qualifying sessions and reset | B |
| Finder · result | Why is this suitable? | Level, partner policy, date, fee and openings | Inspect rotating partners and host | A, B |
| Event · overview | What am I agreeing to? | Time, duration, venue, per-person charge and spaces | Inclusions, court count, cancellation and expected play | A, D |
| Event · roster | Who do I approach? | Host, attendance and my status | Profiles for people who opted in | Test |
| Event · discussion | Has the meeting point changed? | Event identity, latest host instructions and replies | Comment, attach photo, react, remove my post | Test |
| Event · participation | What do I do now? | Join before registration, check in after joining | Copy invitation, deliberate leave control | D, Test |
| Create · basics | Can guests understand my listing? | Venue, date, start, duration and player limit | Court count, level and pairing rules | D |
| Create · money | What will each guest actually pay? | Fixed amount, what's included and optional extras | Cancellation, deposit and refund policy before publishing | A, D |
| Queue · next game | When and where am I playing? | Court, turn, partner and opponents | Wait estimate only with live queue data | E |
| Queue · balance | Why these teams? | Team rating difference and provisional status | Source games, alternatives and organiser override | B, E, Test |
| Score entry | Did I give the right team the point? | Both team names beside scores | Inline validation and confirmation | Test |
| Recap · feedback | Did the game count? | Score, casual or awaiting confirmation | Private balance feedback and re-invite | B, Test |
| Player list | Who could be a good partner? | Area, doubles rating and evidence count | Profile and mutual connections | B, Test |
| Public profile · identity | Can we play together? | Name, broad area, handedness, rating and games | Connect or plan a session | B, Test |
| Public profile · matches | Can I trust this rating? | Confirmed results, dates and recent form | Partner, opponents and venue | B, Test |
| Public profile · hotspots and friends | Do we play in the same places? | Opt-in historical totals and connections | Venue and friend details. Never expose live whereabouts | Test |
| My profile · inbox | Is anyone waiting for me? | Pending opponent submission and exact score | Confirm or dispute before changing rank | Test |
| My profile · progress | What should I do next? | Confirmed matches toward established rating and next event | History, friends, venues and rejoin | Test |

## Decision tests before release

1. Recruit solo newcomers, returning players and organisers separately. Ask each to describe their last actual session before showing any design.
2. Ask players to find a suitable game under a stated budget, then explain what they owe, when they finish, whether they need a partner and whether it affects their rank. Record wrong answers and extra taps.
3. Give two otherwise similar sessions different court counts and attendance. Ask which they would join and why. Compare the importance of more play time versus closer ratings.
4. Ask hosts to reproduce their latest listing. Capture every fee, exception and cancellation term they cannot express. Test the resulting listing with someone else.
5. After play compare actual spend, waits and perceived balance with expectations. Track repeat attendance and organiser reuse. Never substitute clicks for completed games.

## What changed after two Gemini 4 Neon reviews

The first review covered eight mobile screenshots. It identified price pins under controls, a long unsorted list, repetitive imagery, unclear leaderboard links and a destructive action next to reactions. The second review covered six revised screenshots. It found that choosing Beginner still displayed mixed sessions first and that players lacked a session-specific price ceiling.

The prototype now uses exact host-level filters, a per-player budget, a day selector, separate venue and event prices, and an explanation of the sample rating. We deferred numeric tier cutoffs because no validated calibration connects the demo rating to local organiser labels. City and facility data are illustrative. The reviews are usability critiques. They do not replace interviews or measured demand.

## Impeccable trial

Applied the [Impeccable](https://github.com/pbakaus/impeccable) Operate, critique and distill guidance manually to this mobile UI. The trial keeps the Pace identity, eliminates decorative repeated venue art, aligns currency and score columns, uses one consistent hierarchy for selectable lists, and separates primary actions from section navigation. The review compares the same prototype data before and after this pass. No user study has yet ranked the variants.

To evaluate, give the two versions to different first-time players. Ask which court is cheapest, which session they can attend solo for ₱250, and whether a loss changes their rank. Time the answers and count errors before asking about visual preference.
