# FoundrUp

**Reach the founders you actually want to work with.**
Upload your CV, and FoundrUp ranks founders of Indian startups by what you share with them (college, past company, skills, interests). It explains *why* each one is a match, finds their likely email, writes a short personal email from real facts only, and tracks what happened next.

> Built for the Proofr tech internship assignment, using mpped.com as the reference. Test mode only: every email is delivered to **your own inbox**, never to a founder.

## The flow

1. **Your background**: upload a CV (PDF) or paste text. gpt-oss-120b (open-weight) extracts education, companies, skills, interests and highlights. You review them and answer 3 quick questions (roles, sectors, cities).
2. **Find founders**: 172 founders from 87 Indian startups (35 early-stage YC startups imported from public YC pages + 52 well-known ones), ranked by an explainable score that includes how likely the founder is to reply. Every point has a reason ("You both studied at IIT Kharagpur", "You both worked at Flipkart").
3. **Founder profile**: background, past companies, co-founders, the startup, why it's on the list, and the email finder (MX lookup, mail provider, ranked address patterns).
4. **Write & send**: AI drafts a 90–140 word email from facts only, in Warm, Direct or Bold tone. You edit it and send a test to yourself.
5. **Outreach tracker**: status for each founder (sent, replied, meeting, no reply…), notes, reply rate, and "follow up" flags after 4 days.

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

### Environment variables

| Name | What for |
|---|---|
| `MONGODB_URI` | MongoDB Atlas connection string. Without it, data is kept in memory |
| `GROQ_API_KEY` | Free key from console.groq.com. Without it, a rule-based parser and template emails are used |
| `GROQ_MODEL` | Default `openai/gpt-oss-120b` (Llama 3.3 was retired on Groq) |
| `LLM_BASE_URL` | Optional, e.g. `http://localhost:11434/v1` to use a local Ollama model instead |
| `GMAIL_USER`, `GMAIL_APP_PASSWORD` | Send test emails through Gmail (Google Account → Security → App passwords) |
| `TEST_INBOX` | Where test emails go (defaults to `GMAIL_USER`) |

Keys live only in `.env` / Vercel environment settings. `.env` is git-ignored.

## Deploy (Vercel, free)

1. Push to GitHub → import the repo in Vercel (framework preset: **Other**; `vercel.json` handles the rest).
2. Add the environment variables above in *Project → Settings → Environment Variables*.
3. In MongoDB Atlas → Network Access, allow `0.0.0.0/0` (Vercel has no fixed IPs).
4. Deploy. React is served as static files, and `/api/*` runs `api/index.js` (the Express app).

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
client/src/pages/         Background, People, Founder, Outreach
scripts/check-emails.js   Batch email finder / SMTP verifier
```

## API

`GET /api/health` · `GET /api/meta` · `POST /api/profile/parse` · `GET|PUT /api/profile` · `GET /api/matches?q=&sector=&city=` · `GET /api/founders/:id` · `GET /api/founders/:id/email` · `POST /api/founders/:id/draft` · `GET /api/outreach` · `PUT /api/outreach/:founderId` · `POST /api/outreach/:founderId/send`

Users are anonymous: each browser gets a UUID (sent as `x-user-id`), so each visitor has their own profile and outreach without a login.
