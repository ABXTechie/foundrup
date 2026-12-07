# Submission form notes (copy into the Tally form)

## Your database and founder-email approach

**How many startups:** 87 Indian startups, 172 founders. 35 early-stage YC startups (73 founders: Active, India-based, batch 2022+, team of 2–60, hand-picked from 59) are the primary pool. 52 well-known startups (99 founders) are the benchmark layer.

**How sourced:** the open yc-oss mirror of the YC directory, filtered by script (`scripts/import-yc.js`), then each public YC company page read at 1 request / 2 s (allowed by YC's robots.txt). Founder bios restructured by an open-weight LLM with "never add facts" rules (0 invented facts in a 69-item audit). Every startup links to its source.

**How I find and check founder emails:** MX lookup (does the domain take mail, which provider) → the company website → the founder's own public git commits (company-domain addresses only) → the company's real pattern learned from team commits → `first@` fallback. Each address gets a confidence and its evidence. An SMTP RCPT probe with catch-all detection (`--smtp`, needs a VPS with port 25) upgrades "low" to verified without sending anything. On 75 real founders: 11% high, 9% medium, 76% low, and 2 domains flagged as unable to receive mail. 14 of the 15 confirmed addresses use `first@`. Cost: about $3–8 per 1,000 founders, compared with $25–50+ for paid finders.

## Beyond the product (short)

Send from the user's own inbox with reply detection; "why now" hooks (funding, launches, job posts); warm intros through alumni first; a ranker that learns from which signals get replies; founders opting in to student emails, which turns into a talent pool startups hire from (Proofr's B2B side). Full detail is in the methodology doc.

## Links to fill in

- Tool (hosted): `https://<your-project>.vercel.app`
- GitHub: `https://github.com/<you>/foundrup`
- Methodology doc: the Google Doc, shared as "Anyone with the link can view"

## Try it in 60 seconds (for reviewers)

Open the link → **Try it with a sample CV** → **Save & find founders** → **Top 5** → **Generate 5 emails** → review in Messages → **Send test now** or **Schedule**. Every email goes to a test inbox, never to a founder.
