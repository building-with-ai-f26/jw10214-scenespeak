# SceneSpeak

**See the scene. Say it right.**

SceneSpeak helps non-native English speakers who study or work in English turn what they read or heard today into phrases they can actually use.

- **Live app:** https://scenespeak-svse.onrender.com (free hosting: the first visit after a pause can take about a minute)
- **2-minute demo:** https://youtu.be/YRpyjBX1YEs
- **Product Page, PRD and build log:** https://building-with-ai-f26.github.io/jw10214-scenespeak/
- **Sponsor Memo:** [`SPONSOR_MEMO.md`](./SPONSOR_MEMO.md)

## How it works

1. **Pick or paste.** Choose a library card made from a real podcast paragraph (Lenny's Podcast, credited on each card), or paste your own reading, slides or transcript.
2. **Learn.** See the key phrases explained in simple English, each in a real-life scene.
3. **Speak.** Chat with an AI coworker, by voice or typing, until the phrase comes out. Hints help if you get stuck.
4. **Review.** Read one summary (what was good, what to fix, what could be better) and save phrases to your phrasebook.

## Built with

- Plain HTML and JavaScript ([`app/index.html`](./app/index.html))
- A plain Node server with no packages ([`server.js`](./server.js))
- OpenRouter: Gemini 2.5 Flash Lite for phrase search, Gemini 3.8 Flash for Speak and transcription, Gemini 3.8 Flash Lite TTS for the voice
- PostHog analytics; the phrasebook and progress stay in your browser (no accounts, no database)

## Run it locally

You need Node 18 or newer and an [OpenRouter](https://openrouter.ai) API key. AI calls cost money, so use a key with a spending cap.

```bash
git clone https://github.com/building-with-ai-f26/jw10214-scenespeak.git
cd jw10214-scenespeak
cp .env.example .env   # then add your OPENROUTER_API_KEY to .env
node server.js
```

Open http://localhost:3000.

The library cards are not in this repository, because they contain podcast excerpts. A fresh clone therefore has an empty feed; pasting your own text still works.

## Tests and security

- Review rules check (free, no server needed): `node tests/review-rules-check.js`
- Rate-limit check (free, with the server running): `node tests/rate-limit-check.js`
- Speak feedback eval (real, paid AI calls): `node tests/feedback-check.js`; add `--dry-run` to list the cases for free
- Security audit and known limits: [`SECURITY.md`](./SECURITY.md)
- Project rules for coding agents and deploy steps: [`AGENTS.md`](./AGENTS.md)

## Builder

Jiaping Wang (`@jw10214`), Software Engineering with AI, Fall 2026, Pod 8.
