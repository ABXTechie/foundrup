// Founder email finding (free method):
//  1. Take the startup's domain from our database.
//  2. Check the domain's MX records (DNS) - proves the domain accepts email and tells us the provider.
//  3. Generate the common founder address patterns, ranked by how often they appear at Indian startups.
//  4. (Optional, scripts/find-emails.js --smtp) SMTP "RCPT TO" probe + catch-all test from a server with port 25 open.
// Nothing here sends an email.
import { promises as dns } from 'node:dns';

const cache = new Map();

const PROVIDERS = [
  [/google\.com|googlemail\.com/i, 'Google Workspace'],
  [/outlook\.com|protection\.outlook/i, 'Microsoft 365'],
  [/zoho/i, 'Zoho Mail'],
  [/amazonaws|awsapps/i, 'Amazon WorkMail / SES'],
  [/mimecast/i, 'Mimecast'],
  [/proofpoint|pphosted/i, 'Proofpoint'],
];

export function candidateEmails(fullName, domain) {
  const parts = fullName.toLowerCase().replace(/[^a-z\s]/g, '').split(/\s+/).filter(Boolean);
  const first = parts[0];
  const last = parts.length > 1 ? parts[parts.length - 1] : '';
  const list = [[`${first}`, 'first']];
  if (last) {
    list.push(
      [`${first}.${last}`, 'first.last'],
      [`${first}${last}`, 'firstlast'],
      [`${first[0]}${last}`, 'flast'],
      [`${first}${last[0]}`, 'firstl'],
      [`${first}_${last}`, 'first_last'],
      [`${last}`, 'last'],
      [`${first[0]}.${last}`, 'f.last'],
    );
  }
  return list.map(([local, pattern]) => ({ email: `${local}@${domain}`, pattern }));
}

// DNS-over-HTTPS (Cloudflare, free) works on any host; system DNS is the fallback.
async function lookupMx(domain) {
  try {
    const r = await fetch(`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(domain)}&type=MX`, {
      headers: { accept: 'application/dns-json' },
      signal: AbortSignal.timeout(5000),
    });
    const j = await r.json();
    if (j.Status === 3) return []; // NXDOMAIN
    return (j.Answer || [])
      .filter((a) => a.type === 15)
      .map((a) => { const [p, host] = a.data.split(' '); return { priority: +p, exchange: host.replace(/\.$/, '') }; });
  } catch {
    return dns.resolveMx(domain).catch((e) => (['ENODATA', 'ENOTFOUND'].includes(e.code) ? [] : Promise.reject(e)));
  }
}

export async function checkDomain(domain) {
  // DNS_OFFLINE=1 (test suite): skip network lookups entirely.
  if (process.env.DNS_OFFLINE === '1') return { domain, mx: [], provider: null, acceptsMail: false, lookupFailed: true };
  if (cache.has(domain)) return cache.get(domain);
  let mx = [];
  let lookupFailed = false;
  try {
    mx = (await lookupMx(domain)).sort((a, b) => a.priority - b.priority).map((r) => r.exchange).filter(Boolean);
  } catch {
    lookupFailed = true;
  }
  const provider = (PROVIDERS.find(([re]) => mx.some((h) => re.test(h))) || [])[1] || (mx.length ? 'Custom mail server' : null);
  const result = { domain, mx, provider, acceptsMail: mx.length > 0, lookupFailed };
  if (!lookupFailed) cache.set(domain, result);
  return result;
}

// Combines the batch evidence (scripts/find-emails.js: website, git commits, learned patterns)
// with a live MX check. Without evidence, falls back to the most common pattern.
export async function findFounderEmail(founder, domainEv = null) {
  const domain = founder.startup.domain;
  const dom = await checkDomain(domain);
  const candidates = candidateEmails(founder.name, domain);
  const ev = founder.emailEvidence;
  const base = { ...dom, candidates, publicInboxes: domainEv?.publicInboxes || [] };

  if (!dom.acceptsMail) {
    return { ...base, best: null, confidence: 'none', method: dom.lookupFailed ? 'DNS lookup failed, try again.' : 'No MX records: this domain cannot receive email.', source: null };
  }
  if (ev?.email) {
    return { ...base, best: ev.email, confidence: ev.confidence, method: ev.method, source: ev.source, smtp: ev.smtp || null };
  }
  return { ...base, best: candidates[0].email, confidence: 'low', method: 'Most common founder pattern (first@) on a domain with valid MX', source: null };
}
