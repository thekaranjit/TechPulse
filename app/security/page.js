import { getDb, paged, distinct } from '../../lib/db';
import { Pager, Select, Input, val, day } from '../../lib/ui';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Security vulnerability updates', description: 'Recent CVEs, advisories and vendor security updates with severity, impact and mitigation.' };

export default function Security({ searchParams: sp }) {
  getDb();
  const c = [], p = [];
  const f = { vendor: val(sp, 'vendor'), severity: val(sp, 'severity'), cve: val(sp, 'cve'), from: val(sp, 'from'), q: val(sp, 'q') };
  if (f.vendor) { c.push('vendor=?'); p.push(f.vendor); }
  if (f.severity) { c.push('severity=?'); p.push(f.severity); }
  if (f.cve) { c.push('cve_id LIKE ?'); p.push(`%${f.cve}%`); }
  if (f.from) { c.push('published_at>=?'); p.push(f.from); }
  if (f.q) { c.push('(title LIKE ? OR summary LIKE ? OR product LIKE ?)'); p.push(...Array(3).fill(`%${f.q}%`)); }
  if (val(sp, 'exploited')) c.push('exploited=1');
  const page = Math.max(1, parseInt(val(sp, 'page')) || 1);
  const { rows, total, pages } = paged('vulnerabilities', c, p, page);
  return (
    <>
      <h1>Security vulnerability updates</h1>
      <form className="filters">
        <Select name="vendor" label="Vendor" options={distinct('vulnerabilities', 'vendor')} value={f.vendor} />
        <Select name="severity" label="Severity" options={['Critical', 'High', 'Medium', 'Low']} value={f.severity} />
        <Input name="cve" label="CVE number" value={f.cve} />
        <Input name="from" label="Published after" type="date" value={f.from} />
        <Input name="q" label="Keywords" value={f.q} />
        <label>Exploited only<input type="checkbox" name="exploited" value="1" defaultChecked={!!val(sp, 'exploited')} /></label>
        <button type="submit">Apply filters</button>
      </form>
      <p className="meta">{total} results</p>
      {rows.length === 0 && <p className="note">No matching updates. Clear a filter or run a sync from Admin.</p>}
      {rows.map((v) => (
        <article className="item" key={v.id}>
          <h3>{v.title}</h3>
          <div className="meta"><span className={`badge ${v.severity}`}>{v.severity}</span><span>{v.cve_id || 'No CVE'}</span><span>{v.vendor} {v.product}</span><span>{day(v.published_at)}</span>{v.exploited ? <span>Exploited</span> : null}</div>
          {v.summary && <p className="kv">{v.summary}</p>}
          {v.impact && <p className="kv"><b>Impact:</b> {v.impact}</p>}
          {v.mitigation && <p className="kv"><b>Mitigation:</b> {v.mitigation}</p>}
          <p className="kv"><a href={v.url}>Official source</a></p>
        </article>
      ))}
      <Pager base="/security" sp={sp} page={page} pages={pages} />
    </>
  );
}
