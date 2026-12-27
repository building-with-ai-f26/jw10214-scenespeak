# Review Game: Plan (PR 1 in review, PR 2 and 3 not built yet)

## Goal
Give learners a reason to come back, and check that they can still use a phrase days later.

Success (from the Sponsor Memo pilot): 30% of learners return in week 2.

## The game
Only phrases saved in the phrasebook are reviewed. Removing a bookmark keeps its stars, so saving it again restores them.

A phrase's level is shown as **0 to 5 stars**. Each review is a new situation where the phrase is **hidden**: you see the meaning and have to produce it.

| Stars | Stage | How you get there | Next review |
|---|---|---|---|
| ☆ | Saved | Bookmark it without using it yet | in 1 day |
| ★ | Learned | Use it correctly once, in Speak or in a review | in 1 day |
| ★★ | Remembered | Pass the 1-day review | in 3 days |
| ★★★ | Used again | Pass the 3-day review | in 7 days |
| ★★★★ | Solid | Pass the 7-day review | in 14 days |
| ★★★★★ | **Yours** | Pass the 14-day review | done |

| Result of a review | What happens |
|---|---|
| Used on the first reply, no peeking | +1 star |
| Used after a hint, or after "Show phrase" | Same stars, due again tomorrow |
| Not used | -1 star (never below 1 once earned), due tomorrow |

A **Saved** phrase (0 stars) earns its first star the first time it is used correctly, even after a hint. Until then it stays at 0 and is due again tomorrow.

**Everything due today is in one queue**, including anything overdue: most stars first, then the longest overdue. There are no rounds and no limit. After the 5th phrase, a pause shows how many are left, with **Keep going** or **Stop for today**. Stopping costs nothing: finished reviews are saved and the rest stay due.

Finishing or stopping opens a result screen: the stars gained today, each phrase's stars, progress to the next title, and what is due next.

Missing a day costs nothing: phrases just wait. No streaks or points in this version.

### Titles
Titles unlock from **total stars**: the sum of the most stars each phrase has ever had. Losing a star never lowers the total or locks a title again.

| Total stars | Title (placeholder name) |
|---|---|
| 10 | First Words |
| 30 | Meeting Regular |
| 80 | Go-to Speaker |
| 200 | Room Leader |

## Screens
- **Feed:** a banner with everything due, "12 phrases to use today → Start". Hidden when nothing is due.
- **Review:** the current Speak conversation with the meaning on top, the phrase covered and a "3 of 12" counter.
- **Pause:** after the 5th phrase, if any are left.
- **Phrasebook:** each phrase shows its stars, stage and next review date, with the total stars on top.

## How it works
- **Data:** a new `localStorage` key, `scenespeak.review`, holding phrase, meaning, stars, most stars ever and due date. Existing keys are not changed, so no saved phrases are at risk.
- **Existing learners:** bookmarked phrases all become due right away. They start at 0 stars unless already completed in Speak.
- **New situation:** one new route, `/api/review-question`, takes the phrase and meaning and returns a coworker name and question that don't contain the phrase. It uses the cheap phrase model and shares the Speak rate limit.
- **Conversation and summary:** reuse `/api/chat` and `/api/feedback`.

## Three small pull requests
1. **Schedule:** review data, stage rules, a free Node test for the rules, and stars in the phrasebook. The next review date is shown from PR 2, when there is something to do with it.
2. **Review flow:** the new route, the hidden-phrase Speak screen, the pause and the feed banner.
3. **Game layer:** the result screen and titles.

## Measure
New events with numbers only, never phrase text: `review_started`, `review_answered` (stars, result), `phrase_mastered`, `title_unlocked` (total stars).

New screens that show phrases must be added to PostHog's text masking. This changes the masking setting, so it needs approval under AGENTS.md rule 7.

## What could break
- There is no daily limit. With every answer right, daily reviews settle at about 4 times the new phrases a day, and missed days or many old bookmarks make a long queue that may put people off.
- A cleared browser loses review progress. The iPhone home screen version keeps separate data.
- The question or a hint could give the phrase away. The server checks for this.
- There are no reminders: a learner who never opens the app never sees what is due.
- Each review costs about as much as a practice (~$0.005 to $0.01). At 3 new phrases a day, one learner costs about $1.80 to $3.60 a month, which can pass the $2 key cap. Check real usage in the pilot.
- A long queue can hit the Speak rate limit (40 turns and summaries per 10 minutes).
- Waiting days is slow to test, so the rules take "today" as an input.

## Not in this version
Accounts, notifications, combining several phrases in one long conversation, more library content.
