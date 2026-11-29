# SceneSpeak session notes, Nov 28, 2026 (updated end of the second session)

Read this with `AGENTS.md`, `docs/content-plan.md` and `docs/ui-spec.md`. This file is public (the repo is public), so it holds no transcript text.

## Status as of Nov 29 (this section is current; older sections below may be out of date)
- **Live** (`fe78a53`): content library (20 cards), Speak as a conversation (`/api/chat`, then a summary from `/api/feedback`), JSON schema for phrase search, rate limit 20 phrase searches and 40 Speak calls per 10 minutes. `LIBRARY_PATH` and the Secret File are set on Render; deploys may need Manual Deploy.
- **Build 4 (due Mon Nov 30, noon):** Track A. Eval scores 0/10 → 9/10 → 7/10 → 10/10 (`tests/eval-cases.json`, `tests/eval-run.js`; answers and scores are in `content-test/`, not in Git). Scorecard image: `docs/build4-scorecard.png`.
- **Still to do:** one outside target-user review, submit (Product Page URL, note, scorecard screenshot), (build log says about 4 hours).
- **Known issues:** the extra-round question sometimes drifts from the phrase; the summary covers only the last reply; the demo video shows the older Speak screen; some live "better" replies add details the learner did not say.

## Next deadlines (from the course site)
- **Build 4: Test & Improve, due Mon Nov 30 at noon (New York). Not handed in yet.**
- Build 5, due Dec 7.

## What is done
**Earlier on Nov 28:** transcript extraction script, model comparison, first two review rounds, library script, new UI.

**Second session:**
1. **Feed:** cover lines of about 2-3 lines and a short title per card (`CARD_TEXT` in `scripts/build-library.js`). A few covers still wrap to 4 lines on narrow phones.
2. **Library:** reviewed all 27 shortlisted Mosseri paragraphs. New rule: a card shows 3-7 phrases. Result: **20 cards, 74 phrases** (three merged pairs, one card with 2 phrases not shown).
3. **Speak feedback:** now three parts (Good / Fix / Could be better) on `google/gemini-3.8-flash`, 1500-token cap. Phrase extraction in the app still uses 2.5 Flash Lite.
4. **Speak step wording** on the paragraph page now stresses real work use.

AI spend in the second session was about $0.11 up to the model switch, not counting Jenny's own use of the app.

## Speak feedback comparison
Same new prompt, 6 cases, 1 run each (`tests/feedback-check.js`). The pass count comes from keyword checks only.

| Model | Passed | Cost per reply | Time per reply |
|---|---|---|---|
| `google/gemini-2.5-flash-lite` | 1 of 6 | about $0.0001 | about 1 s |
| `anthropic/claude-haiku-5.5` | 4 of 6 | about $0.0003 | about 3 s |
| `google/gemini-3.8-flash` (chosen) | 6 of 6 | about $0.002-0.004 | about 3-5 s |

Known weak spots of the chosen model: it sometimes praises a wrong answer, and its "better" reply can invent a reason the learner did not give.

## Branches
| Branch | State |
|---|---|
| `main` | `0ab814f`. Render deploys this, so the live app has none of the Nov 28 work. |
| `content-fit-test` | Pushed (`608ca42`). No pull request. |
| `new-ui` | Pushed, including these notes. No pull request. |

## Only on Jenny's computer (gitignored, not backed up by Git)
- `content-test/`: extraction output, review answers (`review.json` to `review-4.json`), saved library answers (`library-raw.json`), full model comparison answers (`feedback-compare-*.txt`).
- `app/library.json`: needed for the feed. `node scripts/build-library.js --force` rebuilds it from the saved answers with no new AI calls. It overwrites hand edits.

## PostHog (done Nov 28, local app only)
- **New events:** `card_viewed` (feed cover at least half visible for 1 second, once per card per page load) and `phrase_completed` (`first_time`, `completed_count`). `card_swiped` now has `method` (swipe, button, dot, key); `direction=left` means next. `paragraph_completed` now has `source` and also fires for pasted text.
- **Checked:** events arrive from localhost. One session replay was sampled: reply, feedback, phrase cards, pasted text and phrasebook were masked; feed and paragraph pages (public podcast text) are visible. Masking settings were not changed.
- **Fixed:** the card dots' hidden labels no longer contain the phrase (replay records attributes).
- **Funnels saved in PostHog:** "SceneSpeak library funnel" and "SceneSpeak your text funnel". "SceneSpeak core funnel" is kept for history; `review_finished` is no longer sent.
- **Still to do:** complete a whole new card so the library funnel's last step has data; take Product Page screenshots; check events and a replay on the live site after deploy.
- Local testing is in the same project: filter by host when reading data.

## Go live and security (repeat for the new version)
`SECURITY.md` covers the Build 3 version only. Before and after the next deploy:
- Decide how the library reaches Render (see open decisions).
- Re-check: secrets in repo and history, `/library.json` (new public route), new env vars (`FEEDBACK_MODEL`, `FEEDBACK_MAX_TOKENS`), rate limit (`tests/rate-limit-check.js`).
- Check the OpenRouter spending cap ($2 in `SECURITY.md`). With the new feedback model it covers far fewer replies.
- Run the smoke test in AGENTS.md section 4, on a real phone too, then update `SECURITY.md`.

## Open decisions
1. How do library cards get to Render? One option, not yet checked against Render's docs: upload `library.json` as a Secret File and let the server read its path from an env var. Do not commit it.
2. Is showing starter pack excerpts in a public live app allowed? The content plan says personal, non-commercial use only.
3. Build 4 track. Track A (output quality) fits Speak feedback: the live app still has the old feedback, which can serve as "before".
4. Session replay masking for podcast text.
5. When to resume the other four episodes (paused).

## Known issues
- "Your text" failed once on the sample text (answer cut off at 1500 tokens). `MAX_TOKENS` in `server.js` is now 3000; checked with one real search. Longer texts are not tested.
- Nothing is verified on a real phone (Safari flip animation, on-screen keyboard) or for sound.
- Weak phrases whose practice question can be answered without them: "so to speak", "that was not the case", "For better or for worse", "that's about it", "common misconceptions".
- Near-duplicate phrases: "make informed decisions" (on two cards), "a tailwind" / "a tailwind for us", "a nose for" / "have a nose for".
- Some library paragraphs contain transcript errors, shown as they are.
- Chat history and pasted-text cards disappear on reload (progress and bookmarks stay).
- All cards are from one guest.
- Speak checks one reply at a time; no multi-turn chat; voice is a disabled placeholder.
- `extract-phrases.js` still needs temperature 0 and a 3000-token cap before the next runs.
- `docs/index.html` (build log, PRD) is not updated for Build 4.
