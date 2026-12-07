# FoundrUp: Methodology

**Live tool:** https://foundrup.vercel.app · **Code:** https://github.com/ABXTechie/foundrup

**Try it in 60 seconds:** open the link → *Try it with a sample CV* → *Save & find founders* → *Top 5* → *Generate 5 emails* → review → *Send test now* (opens the real sent email in a test inbox) or *Schedule*. No sign-up, and nothing is ever sent to a founder.

## 1. Approach
**The problem:** a student wants to work at a startup, but cold emails fail for three reasons: they go to the wrong people, they're generic, and they go to founders who never read their inbox. Mapped solves this for investment banking: know the user, find the right people, rank them by common ground, write a personal email, track it. My job was to build that loop for **Indian startups**, with my own database, using only free and open tools.

**What I built:** a web app that runs the whole loop. (1) CV upload → AI extracts facts → the user confirms them and answers 3 questions. (2) Founders ranked by common ground *and* by how likely they are to reply, with every point explained; tick people one by one or pick the "Top 5 / 10 / 25"; a card view and a table view. (3) Founder profile with a bio, sources, and an email card that shows how the email was found and the evidence. (4) **Bulk generate** → a review queue (editor on the left, founder profile on the right, previous/next) → send a test now, or **schedule the batch** across chosen days and a time window. (5) Outbox, outreach tracker (statuses, notes, reply rate, follow-up flags), AI **follow-ups** and **thank-you** emails that build on the thread, and a **meetings calendar**.

**From a minimal brief to a product:** Mapped is now paywalled, so I did not sign up. I studied the product video on its landing page frame by frame and wrote down the loop it shows: upload resume → "finding people for you" → a people table with checkboxes → "Generate emails" with a progress bar → a Messages review screen (subject + body on the left, the person's experience and education on the right, previous / next / send) → "When should these emails start?" (sending days, a time window per day) → a meetings calendar. I rebuilt that loop for Indian startups and cut everything not on it. I built the data and matching first (the core value), then the AI steps, then the UI. Key decisions:
- **Matching is rules, not AI:** instant, free, explainable ("+35: you both studied at IIT Bombay") and easy to debug.
- **AI only where it beats rules:** reading messy CVs, restructuring public bios, and writing natural emails.
- **"Will they reply?" is a ranking signal.** A perfect match with a unicorn CEO is worth less than a good match with a 10-person YC team whose founder reads every email.
- **Everything has a no-key fallback**, so the demo never breaks.
- **Zero-friction demo:** a landing page and a one-click sample CV, so a reviewer goes from link to generated emails in about a minute without uploading anything.

## 2. Data sourcing
**87 startups, 172 founders**, in two layers:

| Layer | Count | Source | Why |
|---|---|---|---|
| Early-stage (primary) | 35 startups, 73 founders | Public YC company pages (`ycombinator.com/companies/<slug>`), filtered from the open **yc-oss** dataset | Small teams where founders hire directly and actually reply |
| Well-known (benchmark) | 52 startups, 99 founders | Company websites and public founder profiles | Aspirational companies; ranked lower for reply chance |

**How the early-stage list was built (reproducible: `scripts/import-yc.js`):**
1. Took the open yc-oss mirror of the YC directory (6,414 companies).
2. Filtered: status Active, based in India, batch 2022 or later, team of 2–60 → **59 companies, 20 hiring now**.
3. Hand-picked 38 I'd want to work at (real product, tech-heavy, a team I'd learn from). Dropped 3: one is US-based, one has no company domain, one lists founders by initials only.
4. Read each public company page (individual company pages are allowed by YC's robots.txt; only search URLs are disallowed), one request every 2 seconds.
5. An LLM restructured each founder's **own public bio** into education and past companies, with "never add facts" rules. Audit: **0 invented facts out of 69 extracted items** (the one flag was correct: the bio said "IITB").
6. Every startup links to its source page in the app.

**My filter for "would I want to work there":** product/tech-led, founder-led, funded (YC) or profitable, and a hard problem to learn from (voice AI, agent infrastructure, cross-border payments, video models).

**Reply likelihood (`reachability`):** team ≤ 25 → High ("founders read their own inbox"); ≤ 60 or early-stage → High; growth stage → Medium; late-stage or public → Low. This adds up to 15 points to the match score, and the list has a "Likely to reply" filter.

## 3. Email-finding method
Founder emails aren't on listing pages, so the pipeline (`scripts/find-emails.js`) **discovers** them from public signals and grades each one:

| Step | Signal | Confidence |
|---|---|---|
| 1 | **MX lookup** via DNS-over-HTTPS: does the domain receive mail, and which provider (Google Workspace, M365…) | gate |
| 2 | **Company website** (home, contact, about, team, careers, privacy, terms): founder's address listed publicly | high |
| 3 | **Founder's own public git commits** (GitHub commit search by name), keeping **only addresses at the company's domain**, which blocks people with the same name | high |
| 4 | **Pattern learning:** commits in the company's public GitHub org reveal the format used by named team members (e.g. `first@`), applied to the founder | medium |
| 5 | **Fallback:** most common founder pattern (`first@`) on a domain with valid MX | low |
| 6 | **SMTP RCPT probe** (`--smtp`): asks the mail server whether the mailbox exists, without sending; detects catch-all domains with a random address first | upgrade to verified |

**Results on my real sample (75 early-stage founders, run on 6 Dec 2026):** 
- 36 company domains: **34 receive mail** (32 Google Workspace, 2 Microsoft 365); 2 have no mail server at all (so we flag them and don't guess).
- **8 founders (11%): high confidence.** Their own address was found in a public source: 5 in their own public git commits, 3 on the company website.
- **7 founders (9%): medium.** The company's real pattern was learned from team members' public commits (4 companies, all `first@`).
- **57 founders (76%): low.** `first@` on a working mail domain. This is backed by the sample itself: **14 of the 15** confirmed addresses use `first@` (the exception is a founder who goes by an initial).
- 25 domains also expose a public team inbox (hello@/careers@), shown as a backup route.
- Next step to move "low" to verified: run `--smtp` from a VPS (port 25 is blocked on my home connection, which I confirmed).

**Honest limits:** SMTP probing needs outbound port 25, which home ISPs and serverless hosts block (confirmed on my machine), so it runs on a ~$5/month VPS. Google Workspace domains often accept every address at RCPT, so for those, catch-all detection matters. GitHub's unauthenticated search allows 10 requests a minute (a token gives 30).

**Privacy choices:** only addresses at the company's own domain are kept. Personal Gmail-type addresses found in commits are ignored on purpose. Other employees' addresses are never stored: only the pattern learned from them.

**Cost per 1,000 founders (approx, check current pricing):**
| Item | Cost |
|---|---|
| DNS-over-HTTPS, website reads, GitHub API (free token) | $0 |
| VPS for SMTP probing (~$5/mo, handles thousands a day) | ~$1–5 |
| Paid verifier only for catch-all/unknown rows (~30% × ~$0.008) | ~$2–3 |
| **Total** | **≈ $3–8 per 1,000 founders** |
| Compare: paid finders (Hunter/Apollo plans) | ≈ $25–50+ |

## 4. Matching and personalisation
**Score (0–100), every point has a reason:**
| Signal | Points |
|---|---|
| Same college (normalised: "IITB" = "IIT Bombay" = "Indian Institute of Technology Bombay") | 35 |
| Same institute family (fellow IITian / BITSian / IIMer) | 15 |
| Same past company ("Flipkart Internet Pvt Ltd" = "Flipkart") | 30 |
| Shared skills with what the startup builds (6 each) | max 24 |
| Sector interest | 15 |
| Likely to reply (team size / stage) | 15 (High) / 6 (Medium) |
| Role fit | 8 |
| Preferred city | 6 |
| Hiring right now (YC jobs board) | 5 |

**Keeping emails true and personal:**
- The model receives only a JSON of verified facts (the user's confirmed profile, the founder record, the match reasons).
- Rules: use only these facts; no embellishing ("daily", "graduated"); never claim the startup is hiring (ask "if you're hiring"); say "we both studied at X" only if X is in the common ground. I added these after catching the model writing "graduated" for a current student and "use daily" for a project.
- 90–140 words, strongest common ground first, one small ask. Three tones.
- The user reviews and edits every email. Generation is bulk, sending is not blind: scheduling only works on drafts the user has seen in the queue, and sends are spread through a time window (default 10:00–14:00, max 10 a day) so they read like personal notes.
- Follow-ups and thank-yous get the previous email (and the user's own chat notes) as facts, with an extra rule I added after the model wrote "I've enjoyed following your recent launches": never claim to have followed the startup's news. While testing the live deployment I caught a first email saying "I've been following Razorpay's approach", so the same rule now applies to first emails too: say why the startup fits the sender's interests, never claim to have followed it. Without an AI key, the thank-you template does not paraphrase the notes, because a template can't check them.

## 5. Tools and AI used
- **OpenAI gpt-oss-120b (open-weight, Apache-2.0)** on Groq's free tier: CV extraction, bio restructuring, email writing. I started on Llama 3.3 70B, but Groq retired it, so I switched with one environment variable. The client is OpenAI-compatible, so local Ollama works too.
- **Claude Code** (AI coding agent): scaffolding, writing and debugging code, browser testing. I reviewed and understand every file.
- **yc-oss** open dataset + public YC company pages: startup sourcing.
- Free infrastructure: Cloudflare DNS-over-HTTPS, the GitHub REST API, Nodemailer + Ethereal / Gmail, MongoDB Atlas M0, Vercel Hobby.
- **Mapped's landing-page product video** for the flow (the tool is now paywalled, so I did not sign up); Proofr's highfinanceresidency.com as the design-taste reference (dark, editorial serif, ember accent).

## 6. Tech stack and architecture
React 19 + Vite + Tailwind v4 → Express 5 API (one Vercel serverless function at `/api/*`) → MongoDB Atlas (profiles, outreach) + versioned data files (startups, email evidence) + Groq (LLM) + DNS-over-HTTPS + Nodemailer. Offline scripts: `import-yc.js` (sourcing) and `find-emails.js` (email discovery). A small scheduler sends due emails (every minute locally, or via a cron hitting `/api/outreach/process-due`), and a claim step makes sure each one goes out once.
- **Tested:** 23 automated tests (Node's built-in runner) cover matching, the data file, email patterns, CV parsing, drafting, the scheduler and the full API flow, fully offline. I also ran the full reviewer path end to end on the live Vercel deployment (sample CV → ranking → 5 AI drafts → test send → scheduled batch).
- **MERN:** the stack I know best, so I can explain every line.
- **Vercel instead of Render:** no 30–50 s cold start, and one link for frontend + API.
- **Data as versioned files:** reproducible, reviewable in git, zero DB reads to rank.
- **Anonymous users:** a UUID per browser, no login friction for a demo.

## 7. Costs
- **Today: ₹0/month.** Vercel Hobby, Atlas M0, Groq free tier (8k tokens/min), Cloudflare DoH, GitHub API, Ethereal/Gmail.
- **At scale (rough):** ~1.5k tokens per email ≈ $0.3–1 per 1,000 emails on Groq's paid tier for gpt-oss models. Email finding ≈ $3–8 per 1,000 founders. Hosting ≈ $20 (Vercel Pro) + $60 (Atlas M10) per month when traffic needs it.

## 8. Limitations and trade-offs
- Free LLM limit (8k tokens/min): fine for a demo; bulk imports need retries (built in) or a paid tier.
- Email verification by SMTP is a script for a VPS, not live in the app (port 25 is blocked on serverless).
- 35 early-stage startups is a curated sample, not full coverage. The pipeline is the product; the list grows by rerunning the scripts.
- Public bios don't always mention a college or past company, so those fields are left empty, never guessed.
- No real sending (by design); reply tracking is manual; no login.
- Scheduled sends run every minute on the local server and on each Outbox load. On Vercel Hobby (cron once a day) a free external cron should hit `POST /api/outreach/process-due` every few minutes.
- Cut on purpose: Gmail OAuth sending, open tracking, *automatic* follow-up sequences (follow-ups are drafted for you but sent by you), calendar sync for meetings, LinkedIn data (against its terms).

## 9. Beyond the product
**Other cold-outreach tools I looked at, and what I'd take from each** (based on their public product pages):
| Tool | What it does well | What I'd borrow |
|---|---|---|
| Mapped (reference) | Resume → ranked people → bulk personal drafts → scheduled sends → meetings | The whole loop; already rebuilt here |
| Apollo.io | Huge contact database + email finder + sequences | Contact enrichment as a paid fallback for rows my free pipeline marks "low" |
| Hunter.io | Domain search, pattern detection, verifier | Same idea as my pattern learning; their verifier for catch-all domains |
| Clay | "Waterfall" enrichment: try provider A, then B, then C | Run free signals first (website, git, MX), pay only for what's still unknown |
| Lemlist / Instantly | Multi-step sequences, send windows, sender warm-up, deliverability | Per-domain daily caps, random jitter, auto-stop on reply, bounce monitoring |
| Job-seeker copilots (e.g. Simplify, Jobright, Careerflow) | Job matching, "insider" connections, LinkedIn/resume help | Combine "who to email" with "which open role", and suggest a warm intro first |

**If I were building it for real:**
- **Send from the user's own inbox** (Gmail/Outlook OAuth), with automatic reply detection to update statuses.
- **"Why now" hooks:** funding rounds, launches and YC job posts become timely openers.
- **Warm paths first:** detect alumni or ex-colleagues inside a startup and suggest asking them for an intro.
- **Learning ranker:** re-weight signals by which ones actually get replies, per segment.
- **Founder-side opt-in:** founders mark "open to cold emails from students", which builds a two-sided network.
- **Proofr angle:** every reply and placement enriches the founder graph and builds a vetted talent pool that startups can hire from: B2C for students, B2B hiring for startups.
- **Scale engineering:** queue-based enrichment workers, cached domain/pattern data, per-domain send limits, deliverability monitoring (SPF/DKIM/DMARC, bounce rate).
