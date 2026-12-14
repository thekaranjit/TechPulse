import Link from 'next/link';
import { getDb } from '../lib/db';
import { day } from '../lib/ui';
export const dynamic = 'force-dynamic';

export default function Home() {
  const d = getDb();
  const n = (t, w = '1=1') => d.prepare(`SELECT COUNT(*) c FROM ${t} WHERE ${w}`).get().c;
  const vulns = d.prepare('SELECT * FROM vulnerabilities ORDER BY published_at DESC LIMIT 4').all();
  const news = d.prepare('SELECT * FROM news ORDER BY published_at DESC LIMIT 4').all();
  return (
    <>
      <h1>Security updates, tech news and real interview questions in one place</h1>
      <p className="lead">TechPulse collects advisories and announcements from official feeds and APIs on a schedule, and publishes interview experiences that candidates chose to share. Pages load from a local database, never from live scraping.</p>
      <form action="/search" className="filters">
        <label>Search everything<input name="q" placeholder="CVE ID, product or keyword" required /></label>
        <button type="submit">Search</button>
      </form>
      <div className="stats">
        <Link href="/security"><strong>{n('vulnerabilities')}</strong>vulnerability updates</Link>
        <Link href="/news"><strong>{n('news')}</strong>technology news articles</Link>
        <Link href="/interviews"><strong>{n('interviews', "status='Approved'")}</strong>interview experiences</Link>
      </div>
      <h2>Latest security updates</h2>
      {vulns.length === 0 && <p className="note">No data yet. The first sync runs about 5 seconds after startup, or open Admin and run a sync.</p>}
      {vulns.map((v) => (
        <div className="item" key={v.id}>
          <h3><a href={v.url}>{v.title}</a></h3>
          <div className="meta"><span className={`badge ${v.severity}`}>{v.severity}</span><span>{v.cve_id}</span><span>{v.vendor}</span><span>{day(v.published_at)}</span></div>
        </div>
      ))}
      <h2>Latest technology news</h2>
      {news.map((a) => (
        <div className="item" key={a.id}>
          <h3><a href={a.url}>{a.title}</a></h3>
          <div className="meta"><span>{a.category}</span><span>{a.vendor}</span><span>{day(a.published_at)}</span></div>
        </div>
      ))}
    </>
  );
}
