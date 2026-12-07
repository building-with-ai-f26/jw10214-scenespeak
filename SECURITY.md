# SECURITY.md

**App type:** AI app. A plain Node server (`server.js`) calls OpenRouter on the visitor's behalf, plus a static page (`app/index.html`). **No database, no accounts, no login.** Learner data (phrasebook, known list) lives only in the visitor's own browser `localStorage`. The one secret is `OPENROUTER_API_KEY`, which stays on the server.

*Status: Build 3 (Go Live & Security Audit). Checked locally on 2026-11-24. Live at https://scenespeak-svse.onrender.com (Render free Web Service, commit `50bde8b`, `TRUST_PROXY=1`); the live rate-limit test passed and the cross-network check confirmed limits are per visitor.*

## What was checked

| Check | How | Result |
|---|---|---|
| Secrets in the repo | Searched all files for `sb_secret_`, `service_role`, `sk-or-`, `sk-ant-`, `sk-proj-`, `sk_live_` | Only hit: the placeholder `sk-or-v1-replace-with-your-key` in `.env.example` |
| Secrets in Git history | `git log -S"sk-or-"` over all commits | Only that same placeholder, in the initial commit |
| `.env` ignored | `git check-ignore -v .env`, `git ls-files` | Ignored (`.gitignore` line 2); not tracked |
| XSS from model or user text | Searched `app/index.html` for `innerHTML` / `eval` | None found; text is rendered as text |
| File access / path tricks | `GET /.env`, `/../server.js`, `/%2e%2e/server.js`, `/app/index.html` | All 404; the server only serves one fixed page |
| Bad input | Malformed JSON, `null`, arrays, wrong types, 5,000-char fields | All 400, no crash |
| Oversized body | 300 KB POST to both endpoints | See "Found" (was a dropped connection) |
| Cross-site / non-JSON POSTs | `text/plain` and no Content-Type | Was accepted; see "Found" |
| Abuse volume | `tests/rate-limit-check.js` (30 calls) | 400 x20, then 429 from request #21 |
| Spoofed `X-Forwarded-For` | 45 requests with a different header each | Ignored unless `TRUST_PROXY=1`; still limited |
| Security headers | `curl -I /` | Missing before; present now (also seen on the live site) |
| Live rate limit on Render | `tests/rate-limit-check.js` against the live URL | 400 x19, then 429 from request #20 (one earlier request in the window was a phone test), `Retry-After` 568 s, friendly message shown |
| Live phone test | Paste, generate, swipe and save on a phone | Worked |
| Per-visitor limit on Render | Used the live app from a phone on cellular data while the laptop's IP was still rate-limited | Phone worked, so each visitor gets their own allowance (`TRUST_PROXY=1` reads the right address) |

## Found, and fixed

1. **No rate limit.** Anyone could call `/api/phrases` and `/api/feedback` in a loop and spend the OpenRouter credit. **Fixed:** per-IP limit in memory, 20 per 10 minutes for `/api/phrases` and 40 for `/api/feedback` (each counted separately), returning `429` with a friendly message and `Retry-After`. The check runs before the request body is read.
2. **Behind Render, every visitor would look like one IP.** **Fixed:** with `TRUST_PROXY=1` the limiter uses the last `X-Forwarded-For` entry (added by the proxy, not forgeable by the client). Off by default, so local runs ignore the header.
3. **API accepted any Content-Type.** A web page on another site could make a visitor's browser POST `text/plain` and burn credit. **Fixed:** API routes require `application/json` (415 otherwise), which forces browsers to do a cross-origin preflight we never allow.
4. **Too-big bodies dropped the connection** instead of returning the friendly 413 message the app expects. **Fixed:** the server now drains the body and answers `413` with `Connection: close`.
5. **No hardening headers.** **Fixed:** `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer` on every response.
6. **No request timeouts** (slow clients could hold connections open). **Fixed:** `headersTimeout` 15 s, `requestTimeout` 30 s. Not load-tested.
7. **Hardcoded port 3000.** **Fixed:** `process.env.PORT || 3000` so Render can assign one.

## Remaining risks (not fixed)

- **Credit drain from many IPs.** A per-IP limit does not stop a spread-out attacker. The real backstop is the spending cap on the OpenRouter key ($2). Keep it, and watch usage after launch.
- **Limiter is in memory.** It resets when the server restarts or sleeps (Render free tier) and is not shared across instances. Fine for one small instance.
- **`TRUST_PROXY` assumes the app is only reachable through Render's proxy.** Confirmed on the live service: a phone on cellular data was not blocked while the laptop's IP was rate-limited, so limits are per visitor. This was checked by hand from one phone and one laptop. If Render's proxy setup ever changes, re-run `tests/rate-limit-check.js` from two networks.
- **No authentication.** Anyone with the URL can use the app, by design for now.
- **Prompt injection** is mitigated in the prompts (pasted text and replies are labeled as data, and output is rendered as text, never as HTML). I did not test it against the live model, because that costs money. Worst case is an odd answer for the person who pasted it.
- **Third parties see user text.** Pasted text goes to OpenRouter. PostHog masks all text and inputs in replays and autocapture (AGENTS.md rule 7 protects this), but the phrasebook is only as private as the visitor's browser.
- **No dependency risk today** (no packages). Re-check if packages are ever added.
- **No automated security tests.** The checks above were run by hand; only the rate-limit script is saved (`tests/rate-limit-check.js`).
- **`HEAD /` returns 404** (the server only answers `GET`). Harmless for visitors, but uptime monitors that use `HEAD` would report the site as down. Planned fix in Build 4.

## Re-audit of the new version (`new-ui`, 2026-11-28, local only)

Local checks started at commit `554e2d7`, before deployment; live results are further down. The sections above describe the Build 3 version. Attacks ran against a separate local server with a fake key and a fake AI, so they cost nothing.

| Check | How | Result |
|---|---|---|
| Secrets in tracked files and history | Pattern search (Build 3 list plus other common key formats) over tracked files and `git log --all -p` | Only the `.env.example` placeholder and this file's own description of the search |
| Real key value | Compared the value in `.env` with history and all non-ignored files, without printing it | Not found |
| Ignored files | `git check-ignore`, history file list | `.env`, `app/library.json` and `content-test/` are ignored and were never committed |
| Transcript text in Git | Searched tracked text files for any 8-word run from the Mosseri paragraphs | None found (images and video not searched) |
| Private files over HTTP | `.env`, `server.js`, `.git`, `content-test`, docs, path-traversal variants | All 404 |
| New `GET /library.json` route | Query string and path tricks, other methods | Serves only that file, with the hardening headers and no CORS header; other methods 404 |
| Bad input | Both API routes: broken JSON, `null`, arrays, wrong types, `text/plain`, 300 KB, over-long fields | 400, 413 or 415; no crash |
| New settings | Sent `model` and `max_tokens` from the client | Ignored; only server env vars set them |
| Rate limit | `tests/rate-limit-check.js`, spoofed `X-Forwarded-For`, 42 feedback calls | Blocked from request 21 (phrases) and 41 (feedback, before the fix below) |
| Page injection | Searched `app/index.html` for `innerHTML`, `eval` and similar | None; the only outside link from data must start with `https://` |
| Session replay | Sampled one local recording | Replies, feedback, cards, pasted text and phrasebook masked (see session notes) |
| Dependencies | No package files; only Node built-ins | Nothing to audit |

### Found, and fixed
1. **The word limit could be bypassed.** 190,000 characters without spaces counted as one word and reached the (fake) AI. **Fixed:** `/api/phrases` also rejects text over 25,000 characters with a 400. Rechecked: 25,001 characters are rejected and never reach the AI; 25,000 are accepted.
2. **Speak feedback costs much more per call.** At the 1500-token cap the worst case is about $0.006 per call. **Reduced:** the feedback limit went from 40 to 20 calls per IP per 10 minutes (rechecked: blocked from call 21). One IP could still spend about $0.11 per 10 minutes and use up a $2 cap in about 3 hours. The cost figures are estimates. The route also still accepts any phrase and line, so it can be called for text unrelated to the app.

### Other remaining risks
- `/library.json` is public by design: anyone with the URL can read all card excerpts. Whether the starter pack license allows this is not confirmed.
- The server listens on all network interfaces, so while it runs locally, others on the same network can use it.
- Calls to OpenRouter have no timeout of their own.
- When an AI answer is unreadable, its first 300 characters are logged; for phrase search that can include pasted text.
- No Content-Security-Policy header. The page loads PostHog and Google Fonts from outside.

### Live checks after deploy (2026-11-28, commit `2622be2`)
| Check | Result |
|---|---|
| Version and library | Live page identical to `main`; library identical to the local file (20 cards, 74 phrases) |
| Key search on the live page and `/library.json` | Nothing found, including the real key value |
| Private files, security headers, 25,001-character text | 404 (400 for `/../.env`); headers present; rejected with 400 |
| Rate limit script | First run passed (429 from request 21) |
| 60 further requests on new connections | **Failed: 25 were let through** although all should have been blocked |

**Rate limit leak.** `TRUST_PROXY` was `1`. Likely cause, not confirmed: the server keyed visitors on the last `X-Forwarded-For` entry, which behind Cloudflare and Render can be a proxy address that changes. **Fix:** use `CF-Connecting-IP`, falling back to the old method. Reproduced locally with changing proxy addresses (60 of 60 allowed before, 20 of 60 after). The Build 3 per-visitor check above relied on the old method.

**Retest after the fix** (commit `8f46ade`, live, empty requests only):

| Check | Result |
|---|---|
| 60 requests on new IPv4 connections | 20 answered 400, then 40 answered 429 |
| While blocked, forged `CF-Connecting-IP` | 403 (the request was rejected; probably by Cloudflare) |
| While blocked, forged `X-Forwarded-For` or `True-Client-IP` | 429, still blocked |

The limit was retested from one network and on the phrase route only; both routes use the same limiter. The limit was then compared with a phone (next table).

**Phone test on the live site** (2026-11-28, Chrome on iOS, from PostHog events and one session replay):

| Check | Result |
|---|---|
| Core flow | Cards viewed and opened, phrases swiped and flipped, two Speak replies completed, phrases bookmarked |
| Per-visitor limit | A phone phrase search succeeded at 23:09:58 UTC while the laptop was rate limited (retest ended 23:04:57; laptop still 429 at 23:12:42). The phone was on 5G (screenshot) |
| Phrase search | The first attempt (23:09:46) showed "The AI answer had an unexpected format" and the second worked. Not a security failure; the cause of the bad answer is not yet known |
| Session replay (sampled) | Typed replies, AI feedback, phrase cards and phrasebook masked; paragraph pages (public podcast text) visible |

### Still to check
- [x] OpenRouter spending limit (confirmed by the account owner).
- [x] After the fix is deployed: live limit on new connections, with and without a forged `CF-Connecting-IP`.
- [x] A phone is not blocked while the laptop is.
- [x] Phone test and a live session replay (sound not confirmed).
- [ ] Find out why the first AI answer was unreadable (check the Render logs).

## Conversation version (2026-11-29)

Speak is now a short conversation. New route `POST /api/chat` (one coworker turn); `POST /api/feedback` gives the summary at the end.

- **Limit:** the two routes share one counter, raised from 20 to **40 calls per IP per 10 minutes**, because one conversation takes up to 4 calls. Worst case, one IP sending only summaries could spend about $0.23 per 10 minutes (estimate) and use up a $2 cap in under 2 hours. The spending limit on the key remains the backstop.
- **Input limits:** at most 3 learner replies and 2 coworker turns, each up to 300 characters; phrase up to 100 and opening line up to 400. Other shapes get a 400.
- **Prompt injection:** replies and earlier coworker turns come from the browser and are treated as data in the prompt. A determined user could still use the route for short unrelated text, within the limit.
- **Checked locally with a fake AI:** validation cases, cleanup of model output, a 502 path, and the shared limit (blocked from call 41).
- **Checked live** (commit `fe78a53`): the page matched `main`; the 10 eval inputs ran through both routes (all 200); 4 replies, a turn-count mismatch, a 301-character reply and broken JSON got 400, and `text/plain` got 415. The 40-call limit itself was not exercised live.

## Live code secret search (2026-11-30)

Downloaded what https://scenespeak-svse.onrender.com serves to a browser and searched it, ignoring case, for `sb_secret_`, `service_role`, `sk-or-`, `sk-ant-`, `sk-proj-` and `sk_live_`. The live page was identical to `app/index.html` on `main` (commit `867570f`).

| Searched | Source | Secret patterns found |
|---|---|---|
| Page HTML, including its inline JavaScript (64,515 bytes) | Live site `/` | None |
| `library.json` (90,001 bytes) | Live site `/library.json` | None |
| `array.js` (396,570 bytes) | PostHog, loaded by the page | None |
| `config.js` (1,194 bytes) | PostHog, remote settings for this project | None |
| `posthog-recorder.js` (244,887 bytes) | PostHog, session replay | None |

**Result: no secrets found.** The only key-like match was the PostHog project token (`phc_`), twice in the page and once in PostHog's `config.js`. It is public by design.

**Own API key:** the same five files were also searched for the real `OPENROUTER_API_KEY` from the local `.env` (the only key in it), both the full value and its last 16 characters, without printing it. Not found.

The page references no JavaScript file of its own on the live site. The three PostHog files are the script the page loads, plus the settings and replay files for it; other files PostHog might load later were not searched. This searched for the six patterns above and that one key, so any other secret in a different format would not be found.


## Voice in Speak (live since 2026-12-06)

- **New route `POST /api/speak`:** sends one line of text to OpenRouter and returns audio, with the same key (server only). Text is capped at 400 characters, JSON is required, and it has its own limit of 40 calls per IP per 10 minutes.
- **Learn page:** the phrase speaker and the scene's Listen button use the same route (a scene is three calls). The page can only ask for one of two fixed voices.
- **Cost risk:** the route reads any short text aloud, not only the app's lines. One IP could spend roughly $0.20 per 10 minutes (estimate). The $2 monthly cap on the key remains the backstop.
- **Microphone:** hold to record, release to send (25 seconds at most). The recording goes to our server and on to Google through OpenRouter to be turned into text; a line at the bottom of the feed says so. The server does not save or log the audio. The learner no longer reviews the words before they are sent.
- **New route `POST /api/transcribe`:** accepts only WAV up to 900 KB as JSON, with its own limit of 40 calls per IP per 10 minutes.
- **Session replay:** voice bubbles sit inside the already masked area. PostHog settings were not changed. Not yet confirmed on a recording.
- **Checked locally with a fake AI:** validation (400, 413, 415), the new limits (429), the browser-voice fallback, blocked and unsupported microphone. Afterwards I tried the live app on my phone and voice worked.
- **Home screen icon (2026-12-07):** the server also serves a web app manifest and four icon files, by exact path only. `/.env` and `/server.js` still return 404 on the live site.
