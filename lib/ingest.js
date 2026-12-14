import { XMLParser } from 'fast-xml-parser';
import { getDb, SOURCES } from './db';

const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: '@_' });
const running = (globalThis.__tpRunning ??= new Set());
const HEADERS = { 'User-Agent': 'TechPulseLocal/0.1 (local testing)', Accept: '*/*' };

const strip = (s) => String(s ?? '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 400);
const iso = (d) => { const t = new Date(d); return isNaN(t) ? new Date().toISOString() : t.toISOString(); };
const txt = (v) => (v && typeof v === 'object' ? v['#text'] : v);

async function get(url, json) {
  const r = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error(`${url} returned ${r.status}`);
  return json ? r.json() : r.text();
}

function categorize(title, fallback) {
  if (/kubernetes|k8s/i.test(title)) return 'Kubernetes';
  if (/security|vulnerab|cve/i.test(title)) return 'Cybersecurity';
  if (/\bAI\b|machine learning|LLM|copilot|openai/i.test(title)) return 'AI / Machine Learning';
  return fallback;
}

const CONNECTORS = {
  async feed(cfg, d) {
    const f = parser.parse(await get(cfg.url));
    const items = [].concat(f.rss?.channel?.item ?? f.feed?.entry ?? []);
    const ins = d.prepare('INSERT OR IGNORE INTO news(source,external_id,title,summary,category,vendor,published_at,url) VALUES(?,?,?,?,?,?,?,?)');
    let inserted = 0;
    for (const i of items) {
      const l = Array.isArray(i.link) ? i.link.find((x) => x['@_rel'] === 'alternate') ?? i.link[0] : i.link;
      const url = l?.['@_href'] ?? txt(l);
      const title = strip(txt(i.title));
      if (!url || !title) continue;
      const id = String(txt(i.guid) ?? txt(i.id) ?? url);
      inserted += ins.run(cfg.key, id, title, strip(txt(i.description) ?? txt(i.summary) ?? txt(i.content)), categorize(title, cfg.category), cfg.vendor, iso(i.pubDate ?? i.published ?? i.updated), url).changes;
    }
    return { fetched: items.length, inserted };
  },
  async kev(cfg, d) {
    const j = await get(cfg.url, true);
    const ins = d.prepare('INSERT OR IGNORE INTO vulnerabilities(source,external_id,cve_id,title,summary,impact,mitigation,severity,exploited,vendor,product,published_at,url) VALUES(?,?,?,?,?,?,?,?,1,?,?,?,?)');
    let inserted = 0;
    for (const v of j.vulnerabilities.slice(-200)) {
      inserted += ins.run(cfg.key, v.cveID, v.cveID, v.vulnerabilityName, v.shortDescription, v.knownRansomwareCampaignUse === 'Known' ? 'Used in ransomware campaigns' : 'Actively exploited in the wild', v.requiredAction, 'High', v.vendorProject, v.product, iso(v.dateAdded), `https://nvd.nist.gov/vuln/detail/${v.cveID}`).changes;
    }
    return { fetched: j.vulnerabilities.length, inserted };
  },
  async ghsa(cfg, d) {
    const j = await get(cfg.url, true);
    const ins = d.prepare('INSERT OR IGNORE INTO vulnerabilities(source,external_id,cve_id,title,summary,impact,mitigation,severity,exploited,vendor,product,published_at,url) VALUES(?,?,?,?,?,?,?,?,0,?,?,?,?)');
    let inserted = 0;
    for (const a of j) {
      const v = a.vulnerabilities?.[0];
      const sev = a.severity ? a.severity[0].toUpperCase() + a.severity.slice(1) : 'Unknown';
      inserted += ins.run(cfg.key, a.ghsa_id, a.cve_id, strip(a.summary), strip(a.description), a.cvss?.score ? `CVSS ${a.cvss.score}` : null, v?.first_patched_version ? `Upgrade to ${v.first_patched_version}` : 'See advisory', sev, v?.package?.ecosystem ?? 'GitHub', v?.package?.name, iso(a.published_at), a.html_url).changes;
    }
    return { fetched: j.length, inserted };
  },
};

export async function runSync(key) {
  const d = getDb();
  const s = d.prepare('SELECT * FROM sources WHERE key=?').get(key);
  const cfg = SOURCES.find((x) => x.key === key);
  if (!s || !s.enabled || !cfg || running.has(key)) return; // lock: one run per source
  running.add(key);
  const job = d.prepare('INSERT INTO sync_jobs(source,started_at,status) VALUES(?,?,?)').run(key, new Date().toISOString(), 'Running').lastInsertRowid;
  try {
    const r = await CONNECTORS[cfg.type](cfg, d);
    d.prepare('UPDATE sources SET last_success=?, failures=0 WHERE key=?').run(new Date().toISOString(), key);
    d.prepare("UPDATE sync_jobs SET finished_at=?, status='Succeeded', fetched=?, inserted=? WHERE id=?").run(new Date().toISOString(), r.fetched, r.inserted, job);
  } catch (e) {
    d.prepare('UPDATE sources SET failures=failures+1, enabled=CASE WHEN failures+1>=5 THEN 0 ELSE enabled END WHERE key=?').run(key); // circuit breaker
    d.prepare("UPDATE sync_jobs SET finished_at=?, status='Failed', error=? WHERE id=?").run(new Date().toISOString(), String(e.message).slice(0, 500), job);
  } finally {
    running.delete(key);
  }
}

export function startScheduler() {
  if (globalThis.__tpSched || process.env.ENABLE_SCHEDULER === 'false') return;
  globalThis.__tpSched = true;
  const all = () => SOURCES.reduce((p, s) => p.then(() => runSync(s.key)), Promise.resolve());
  setTimeout(all, 5000);
  setInterval(all, (Number(process.env.SYNC_MINUTES) || 30) * 60000);
}
