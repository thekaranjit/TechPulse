import Database from 'better-sqlite3';
import fs from 'fs';

export const SOURCES = [
  { key: 'cisa-kev', name: 'CISA Known Exploited Vulnerabilities', domain: 'Vuln', type: 'kev', url: 'https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json' },
  { key: 'github-advisories', name: 'GitHub Security Advisories', domain: 'Vuln', type: 'ghsa', url: 'https://api.github.com/advisories?per_page=50' },
  { key: 'aws-news', name: 'AWS News Blog', domain: 'News', type: 'feed', vendor: 'AWS', category: 'Cloud Computing', url: 'https://aws.amazon.com/blogs/aws/feed/' },
  { key: 'github-blog', name: 'GitHub Blog', domain: 'News', type: 'feed', vendor: 'GitHub', category: 'DevOps', url: 'https://github.blog/feed/' },
  { key: 'k8s-blog', name: 'Kubernetes Blog', domain: 'News', type: 'feed', vendor: 'Kubernetes', category: 'Kubernetes', url: 'https://kubernetes.io/feed.xml' },
  { key: 'cncf-blog', name: 'CNCF Blog', domain: 'News', type: 'feed', vendor: 'CNCF', category: 'Cloud Computing', url: 'https://www.cncf.io/feed/' },
  { key: 'azure-blog', name: 'Microsoft Azure Blog', domain: 'News', type: 'feed', vendor: 'Microsoft', category: 'Azure', url: 'https://azure.microsoft.com/en-us/blog/feed/' },
  { key: 'google-security', name: 'Google Security Blog', domain: 'News', type: 'feed', vendor: 'Google', category: 'Cybersecurity', url: 'https://security.googleblog.com/feeds/posts/default' },
];

let db;
export function getDb() {
  if (db) return db;
  fs.mkdirSync('data', { recursive: true });
  db = new Database('data/techpulse.db');
  db.pragma('journal_mode = WAL');
  db.exec(`
    CREATE TABLE IF NOT EXISTS sources(key TEXT PRIMARY KEY, name TEXT, domain TEXT, url TEXT, enabled INTEGER DEFAULT 1, last_success TEXT, failures INTEGER DEFAULT 0);
    CREATE TABLE IF NOT EXISTS vulnerabilities(id INTEGER PRIMARY KEY, source TEXT, external_id TEXT, cve_id TEXT, title TEXT, summary TEXT, impact TEXT, mitigation TEXT, severity TEXT, exploited INTEGER DEFAULT 0, vendor TEXT, product TEXT, published_at TEXT, url TEXT, UNIQUE(source, external_id));
    CREATE TABLE IF NOT EXISTS news(id INTEGER PRIMARY KEY, source TEXT, external_id TEXT, title TEXT, summary TEXT, category TEXT, vendor TEXT, published_at TEXT, url TEXT, UNIQUE(source, external_id));
    CREATE TABLE IF NOT EXISTS interviews(id INTEGER PRIMARY KEY, company TEXT, role TEXT, technology TEXT, level TEXT, cloud TEXT, interview_date TEXT, rounds TEXT, questions TEXT, source_url TEXT, status TEXT DEFAULT 'Pending', created_at TEXT DEFAULT CURRENT_TIMESTAMP);
    CREATE TABLE IF NOT EXISTS sync_jobs(id INTEGER PRIMARY KEY, source TEXT, started_at TEXT, finished_at TEXT, status TEXT, fetched INTEGER, inserted INTEGER, error TEXT);
  `);
  const ins = db.prepare('INSERT OR IGNORE INTO sources(key,name,domain,url) VALUES(?,?,?,?)');
  SOURCES.forEach((s) => ins.run(s.key, s.name, s.domain, s.url));
  if (!db.prepare('SELECT COUNT(*) c FROM interviews').get().c) {
    const i = db.prepare("INSERT INTO interviews(company,role,technology,level,cloud,interview_date,rounds,questions,source_url,status) VALUES(?,?,?,?,?,?,?,?,?,'Approved')");
    i.run('Sample Corp (demo data)', 'Cloud Engineer', 'Azure', 'Mid', 'Azure', '2026-10-01', 'Round 1: screening. Round 2: Azure networking and IaC. Round 3: system design.', 'How do you secure traffic between App Service and Azure SQL?\nExplain Bicep modules versus ARM templates.\nHow would you design zero-downtime deployments?', '');
    i.run('Sample Corp (demo data)', 'DevOps Engineer', 'Kubernetes', 'Senior', 'AWS', '2026-09-15', 'Round 1: Kubernetes fundamentals. Round 2: CI/CD design.', 'What happens when you run kubectl apply?\nHow do you debug a CrashLoopBackOff pod?\nCompare blue/green and canary releases.', '');
  }
  return db;
}

// Generic paged query. Callers pass fixed table names and parameterised conditions only.
export function paged(table, conds, params, page, order = 'published_at DESC', size = 15) {
  const d = getDb();
  const w = conds.length ? 'WHERE ' + conds.join(' AND ') : '';
  const total = d.prepare(`SELECT COUNT(*) c FROM ${table} ${w}`).get(...params).c;
  const rows = d.prepare(`SELECT * FROM ${table} ${w} ORDER BY ${order} LIMIT ${size} OFFSET ?`).all(...params, (page - 1) * size);
  return { rows, total, pages: Math.max(1, Math.ceil(total / size)) };
}

export const distinct = (t, c, where = '1=1') =>
  getDb().prepare(`SELECT DISTINCT ${c} v FROM ${t} WHERE ${where} AND ${c} IS NOT NULL AND ${c}<>'' ORDER BY 1`).all().map((r) => r.v);
