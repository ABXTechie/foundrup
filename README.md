# FoundrUp

**Reach the founders you actually want to work with.**
Upload your CV, and FoundrUp ranks founders of Indian startups by what you share with them (college, past company, skills, interests). It explains *why* each one is a match, finds their likely email, writes a short personal email from real facts only, and tracks what happened next.

**Live app: https://foundrup.vercel.app** · No sign-up needed · [Methodology](METHODOLOGY.md)

> Built for the Proofr tech internship assignment, with Mapped (mpped.com) as the reference: its workflow was rebuilt from the landing-page product video, since the tool is paywalled. Test mode only: every email goes to a test inbox (Ethereal on the hosted app, with a link to open the sent email), never to a founder.

## Try it in 60 seconds

Open **https://foundrup.vercel.app** → **Try it with a sample CV** → **Save & find founders** → **Top 5** → **Generate 5 emails** → review them in **Messages** → **Send test now** or **Schedule**. Nothing reaches a founder: every email goes to a test inbox.

## The flow

1. **Your background**: upload a CV (PDF) or paste text. gpt-oss-120b (open-weight) extracts education, companies, skills, interests and highlights. You review them and answer 3 quick questions (roles, sectors, cities).
2. **Find founders**: 172 founders from 87 Indian startups (35 early-stage YC startups imported from public YC pages + 52 well-known ones), ranked by an explainable score that includes how likely the founder is to reply. Every point has a reason ("You both studied at IIT Kharagpur", "You both worked at Flipkart").
3. **Founder profile**: background, past companies, co-founders, the startup, why it's on the list, and the email finder (MX lookup, mail provider, ranked address patterns).
4. **Generate in bulk**: tick founders (or "Top 5/10/25") and generate all their emails at once, with a progress bar you can cancel. Each email is 90–140 words from facts only, in Warm, Direct or Bold tone.
5. **Review & send (Messages)**: a queue with the editor on the left and the founder's profile on the right; previous/next, rewrite, discard, or send a test now.
6. **Schedule**: pick sending days, a time window and a daily cap; emails are spread through the window and sent by the scheduler. The Outbox shows what goes out when, with Unschedule.
7. **Track**: status for each founder (sent, replied, meeting, no reply…), notes, reply rate, "follow up" flags after 4 days, AI follow-ups and thank-you emails that build on the thread, and a **Meetings** calendar.

The flow follows the reference product video (Mapped's landing page), not a Mapped account.

## Tech stack

| Layer | Choice |
|---|---|
| Frontend | React 19 + Vite + Tailwind CSS v4, lucide icons |
| Backend | Node.js + Express 5, deployed as a single Vercel serverless function |
| Database | MongoDB Atlas (free M0) for profiles and outreach. The startup DB is versioned code in `server/data/startups.js` |
| AI | OpenAI gpt-oss-120b (open-weight, Apache-2.0) on Groq's free tier, through an OpenAI-compatible API, so it can swap to local Ollama |
| CV parsing | `unpdf` (serverless-friendly PDF text extraction) |
| Email finding | DNS-over-HTTPS MX lookup (Cloudflare) + pattern ranking; optional SMTP RCPT probe script |
| Sending | Nodemailer: Gmail app password, or Ethereal (fake SMTP with preview links) when not configured |
| Hosting | Vercel (free) |

Everything degrades gracefully: with no keys at all, the app still runs end to end (rule-based CV parser, template emails, in-memory storage, Ethereal sends).

## Run locally

```bash
npm install
cp .env.example .env      # fill in what you have; all keys are optional for a local demo
npm run dev               # API on :5000, web on http://localhost:5173
```

#### Tests

```bash
npm test
```

23 tests (Node's built-in runner, no extra dependencies) cover matching and ranking, the data file, email patterns, the CV parser, email drafting, the send scheduler, and the full API flow (profile → matches → bulk drafts → edit → send → follow-up → meeting → thank-you → schedule → unschedule → scheduled send, exactly once). They run fully offline: in-memory store, `MAIL_TRANSPORT=json` (nothing is sent) and `DNS_OFFLINE=1`.

### Environment variables

| Name | What for |
|---|---|
| `MONGODB_URI` | MongoDB Atlas connection string. Without it, data is kept in memory |
| `GROQ_API_KEY` | Free key from console.groq.com. Without it, a rule-based parser and template emails are used |
| `GROQ_MODEL` | Default `openai/gpt-oss-120b` (Llama 3.3 was retired on Groq) |
| `LLM_BASE_URL` | Optional, e.g. `http://localhost:11434/v1` to use a local Ollama model instead |
| `GMAIL_USER`, `GMAIL_APP_PASSWORD` | Send test emails through Gmail (Google Account → Security → App passwords) |
| `TEST_INBOX` | Where test emails go (defaults to `GMAIL_USER`) |
| `MAIL_TRANSPORT` | Set to `json` to log emails instead of sending (used by tests) |

Keys live only in `.env` / Vercel environment settings. `.env` is git-ignored.

## Deploy (Vercel, free)

1. Push to GitHub → import the repo in Vercel (framework preset: **Other**; `vercel.json` handles the rest).
2. Add the environment variables above in *Project → Settings → Environment Variables*.
3. In MongoDB Atlas → Network Access, allow `0.0.0.0/0` (Vercel has no fixed IPs).
4. Deploy. React is served as static files, and `/api/*` runs `api/index.js` (the Express app).

### Scheduled sending

Locally, `server/dev.js` sends due emails every minute. Opening the Outbox also triggers a run. On Vercel Hobby, point a free external cron (e.g. cron-job.org) at `POST /api/outreach/process-due` every 5 minutes. A claim step (`scheduled → sending`) makes sure each email is sent once even if two runs overlap.

## Founder email finder

```bash
node --env-file=.env scripts/import-yc.js     # YC source data -> server/data/yc-startups.json
node --env-file=.env scripts/find-emails.js   # website + git commits + pattern learning -> server/data/email-evidence.json
node --env-file=.env scripts/find-emails.js --smtp   # + SMTP verification (needs port 25, e.g. a VPS)
```

Latest run (75 early-stage founders): 8 high confidence (public git commits or company website), 7 medium (company pattern learned from team commits), 57 low (first@ on a working mail domain), 3 with no mail server. 14 of the 15 confirmed addresses use first@.

## Project structure

```
api/index.js              Vercel entry -> Express app
server/app.js             All API routes
server/store.js           MongoDB models (+ in-memory fallback)
server/data/startups.js   The startup + founder database
server/lib/match.js       Explainable scoring (college/company/skills/sector/role/city)
server/lib/cv.js          PDF -> text -> structured profile
server/lib/draft.js       Fact-grounded email drafting
server/lib/emailFinder.js MX lookup + address patterns
server/lib/mailer.js      Test-only sending
server/lib/schedule.js    Spreads a batch over sending days and a time window (shared with the UI preview)
client/src/pages/         Background, People, Founder, Messages, Outreach, Meetings
test/                     node:test suites (npm test)
scripts/find-emails.js    Batch email finder / SMTP verifier
```

## API

`GET /api/health` · `GET /api/meta` · `POST /api/profile/parse` · `GET|PUT /api/profile` · `GET /api/matches?q=&sector=&city=` · `GET /api/founders/:id` · `GET /api/founders/:id/email` · `POST /api/founders/:id/draft` · `GET /api/outreach` · `PUT /api/outreach/:founderId` · `DELETE /api/outreach/:founderId` · `POST /api/outreach/:founderId/send` · `POST /api/outreach/schedule` · `POST /api/outreach/:founderId/unschedule` · `POST /api/outreach/process-due`

`POST /api/founders/:id/draft` takes `{ tone, kind }`, where kind is `first`, `followup` or `thanks`.

Users are anonymous: each browser gets a UUID (sent as `x-user-id`), so each visitor has their own profile and outreach without a login.
