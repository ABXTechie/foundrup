// Founder email discovery + verification pipeline (free).
//
//   node --env-file=.env scripts/find-emails.js            -> server/data/email-evidence.json
//   node --env-file=.env scripts/find-emails.js --smtp     -> + SMTP RCPT check (needs outbound port 25: run on a VPS)
//   GITHUB_TOKEN=... speeds up GitHub steps (optional; unauthenticated limits are respected).
//
// Signals, strongest first:
//   A. EXACT  - the founder's own address at the company domain appears in a public source
//               (their public git commits, or the company website).
//   B. LEARNED - another person's address at the same domain reveals the company's pattern
//               (e.g. "anoop.jaiswal@x.com" => first.last@), which we apply to the founder.
//   C. GUESS  - most common founder pattern (first@) on a domain with valid MX.
//   + SMTP    - optional RCPT TO probe with catch-all detection, upgrades/downgrades the above.
//
// Privacy: only addresses at the company's own domain are kept. Personal addresses (gmail etc.)
// found in commits are ignored on purpose, and other employees' addresses are never stored:
// only the pattern learned from them.
import fs from 'node:fs';
import net from 'node:net';
import { founders } from '../server/lib/founders.js';
import { checkDomain, candidateEmails } from '../server/lib/emailFinder.js';

const SMTP = process.argv.includes('--smtp');
const ONLY_EARLY = !process.argv.includes('--all'); // default: early-stage founders (the ones likely to reply)
const GH = { Accept: 'application/vnd.github+json', 'User-Agent': 'foundrup-email-finder', ...(process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {}) };
const SEARCH_GAP = process.env.GITHUB_TOKEN ? 2200 : 6500; // search API: 30/min with token, 10/min without
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const GENERIC = /^(hello|hi|info|contact|support|help|careers|jobs|hiring|team|founders|sales|press|media|hr|admin|privacy|legal|security|partners|partnerships|business|billing|accounts|noreply|no-reply|feedback|grievance|compliance|investors|ops|care|dpo|abuse|marketing)$/i;
const mask = (e) => e.replace(/^(.)[^@]*/, '$1***');

const onDomain = (email, domain) => email.toLowerCase().endsWith(`@${domain}`) || email.toLowerCase().endsWith(`.${domain}`);

function patternOf(name, local) {
  const hit = candidateEmails(name, 'x').find((c) => c.email.split('@')[0] === local.toLowerCase());
  return hit?.pattern || null;
}
function applyPattern(name, pattern, domain) {
  return candidateEmails(name, domain).find((c) => c.pattern === pattern)?.email || null;
}

// --- website: a few public pages a visitor would open ---
async function siteEmails(domain) {
  const found = new Map();
  for (const path of ['', 'contact', 'contact-us', 'about', 'about-us', 'team', 'careers', 'privacy', 'privacy-policy', 'terms']) {
    const url = `https://${domain}/${path}`;
    try {
      const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (FoundrUp research)' }, redirect: 'follow', signal: AbortSignal.timeout(8000) });
      if (!r.ok) continue;
      const html = (await r.text()).slice(0, 2_000_000);
      for (const m of html.matchAll(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi)) {
        const e = m[0].toLowerCase().replace(/\.$/, '');
        if (onDomain(e, domain) && !/\.(png|jpg|svg|webp)$/.test(e) && !found.has(e)) found.set(e, url);
      }
    } catch { /* page missing or blocked: skip */ }
    await sleep(400);
  }
  return [...found].map(([email, url]) => ({ email, url }));
}

// --- GitHub: commits in the company's public org (pattern learning) ---
async function orgCommitAuthors(orgUrl, domain) {
  const org = orgUrl?.match(/github\.com\/([^/]+)/)?.[1];
  if (!org) return [];
  const out = [];
  try {
    const repos = await (await fetch(`https://api.github.com/users/${org}/repos?sort=pushed&per_page=5`, { headers: GH })).json();
    for (const repo of (Array.isArray(repos) ? repos : []).filter((r) => !r.fork).slice(0, 3)) {
      const commits = await (await fetch(`https://api.github.com/repos/${repo.full_name}/commits?per_page=100`, { headers: GH })).json();
      for (const c of Array.isArray(commits) ? commits : []) {
        const a = c.commit?.author;
        if (a?.email && onDomain(a.email, domain)) out.push({ name: a.name, email: a.email.toLowerCase(), source: `https://github.com/${repo.full_name}` });
      }
    }
  } catch { /* rate limited or missing */ }
  return out;
}

// --- GitHub: the founder's own public commits ---
async function founderCommitEmails(name, domain) {
  try {
    const r = await fetch(`https://api.github.com/search/commits?q=${encodeURIComponent(`author-name:"${name}"`)}&per_page=100`, { headers: GH });
    const j = await r.json();
    if (!j.items) return { error: j.message || 'search failed' };
    const hits = j.items.filter((i) => i.commit.author.email && onDomain(i.commit.author.email, domain));
    return { hits: hits.map((i) => ({ email: i.commit.author.email.toLowerCase(), source: i.html_url })) };
  } catch (e) {
    return { error: e.message };
  }
}

// --- optional SMTP probe (no mail is sent) ---
function smtpProbe(mxHost, addresses, timeout = 9000) {
  return new Promise((resolve) => {
    const results = {};
    const queue = ['HELO foundrup.app', 'MAIL FROM:<>', ...addresses.map((a) => `RCPT TO:<${a}>`), 'QUIT'];
    let step = -1;
    let buf = '';
    const sock = net.connect(25, mxHost);
    sock.setTimeout(timeout, () => { sock.destroy(); resolve({ error: 'timeout (port 25 blocked?)' }); });
    sock.on('error', (e) => resolve({ error: e.code || e.message }));
    sock.on('data', (d) => {
      buf += d.toString();
      const last = buf.split(/\r?\n/).filter(Boolean).pop() || '';
      if (!/\r?\n$/.test(buf) || /^\d{3}-/.test(last)) return;
      const cmd = queue[step];
      if (cmd?.startsWith('RCPT')) results[cmd.slice(9, -1)] = parseInt(last.slice(0, 3), 10);
      buf = '';
      step += 1;
      if (step < queue.length) sock.write(`${queue[step]}\r\n`);
      else { sock.end(); resolve({ results }); }
    });
    sock.on('end', () => resolve({ results }));
  });
}

// ---------------- run ----------------
const targets = founders.filter((f) => !ONLY_EARLY || f.startup.stage === 'Early');
const domains = [...new Set(targets.map((f) => f.startup.domain))];
const evidence = { generatedAt: new Date().toISOString(), smtp: SMTP, domains: {}, founders: {} };

console.log(`Checking ${targets.length} founders across ${domains.length} domains…`);
for (const domain of domains) {
  let dom = await checkDomain(domain);
  for (let i = 0; i < 2 && dom.lookupFailed; i++) { await sleep(2000); dom = await checkDomain(domain); } // retry transient DNS failures
  const site = await siteEmails(domain);
  const st = targets.find((f) => f.startup.domain === domain).startup;
  const orgAuthors = await orgCommitAuthors(st.github, domain);

  // learn the pattern from any named person's address at this domain
  let learned = null;
  for (const a of orgAuthors) {
    const p = patternOf(a.name || '', a.email.split('@')[0]);
    if (p) { learned = { pattern: p, from: 'public commit by a team member', source: a.source }; break; }
  }
  evidence.domains[domain] = {
    mx: dom.mx[0] || null, provider: dom.provider, acceptsMail: dom.acceptsMail,
    publicInboxes: site.filter((s) => GENERIC.test(s.email.split('@')[0])).map((s) => s.email),
    learnedPattern: learned,
    _siteNamed: site.filter((s) => !GENERIC.test(s.email.split('@')[0])),
  };
  process.stdout.write(`  ${domain}: MX ${dom.provider || 'none'}, site ${site.length}, org commits ${orgAuthors.length}${learned ? `, pattern ${learned.pattern}` : ''}\n`);
}

for (const f of targets) {
  const { domain } = f.startup;
  const d = evidence.domains[domain];
  const cands = candidateEmails(f.name, domain);
  const row = { email: null, confidence: 'none', method: 'No MX: domain does not receive mail', source: null };

  if (d.acceptsMail) {
    // A1: founder's own address on the company site
    const siteHit = d._siteNamed.find((s) => cands.some((c) => c.email === s.email));
    // A2: founder's own public commits at the company domain
    const gh = await founderCommitEmails(f.name, domain);
    await sleep(SEARCH_GAP);
    const ghHit = gh.hits?.find((h) => cands.some((c) => c.email === h.email)) || gh.hits?.[0];

    if (siteHit) Object.assign(row, { email: siteHit.email, confidence: 'high', method: 'Listed on the company website', source: siteHit.url });
    else if (ghHit) Object.assign(row, { email: ghHit.email, confidence: 'high', method: "Found in the founder's own public git commits", source: ghHit.source });
    else if (d.learnedPattern) Object.assign(row, { email: applyPattern(f.name, d.learnedPattern.pattern, domain), confidence: 'medium', method: `Company pattern (${d.learnedPattern.pattern}@) learned from a ${d.learnedPattern.from}`, source: d.learnedPattern.source });
    else Object.assign(row, { email: cands[0].email, confidence: 'low', method: 'Most common founder pattern (first@) + valid MX', source: null });

    if (SMTP) {
      const random = `zz${Math.random().toString(36).slice(2, 10)}@${domain}`;
      const probe = await smtpProbe(d.mx, [random, row.email]);
      if (probe.error) row.smtp = `unavailable (${probe.error})`;
      else if (probe.results[random] === 250) row.smtp = 'catch-all domain: cannot confirm';
      else if (probe.results[row.email] === 250) { row.smtp = 'mailbox exists'; if (row.confidence !== 'high') row.confidence = 'high'; }
      else row.smtp = `rejected (${probe.results[row.email]})`;
    }
  }
  evidence.founders[f.id] = row;
  console.log(`  ${row.confidence.padEnd(6)} ${f.name.padEnd(28)} ${row.email ? mask(row.email) : '-'}  (${row.method})`);
}

for (const d of Object.values(evidence.domains)) delete d._siteNamed; // don't keep other people's addresses
fs.writeFileSync('server/data/email-evidence.json', JSON.stringify(evidence, null, 1));

const tally = Object.values(evidence.founders).reduce((a, r) => ((a[r.confidence] = (a[r.confidence] || 0) + 1), a), {});
console.log('\nConfidence:', tally, '\nWrote server/data/email-evidence.json');
