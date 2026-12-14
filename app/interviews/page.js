import Link from 'next/link';
import { getDb, paged, distinct } from '../../lib/db';
import { Pager, Select, Input, val, day } from '../../lib/ui';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Interview experiences', description: 'Interview rounds and questions shared by candidates for cloud, DevOps, security and data roles.' };
const W = "status='Approved'";

export default function Interviews({ searchParams: sp }) {
  getDb();
  const c = [W], p = [];
  const f = { company: val(sp, 'company'), technology: val(sp, 'technology'), role: val(sp, 'role'), level: val(sp, 'level'), cloud: val(sp, 'cloud'), q: val(sp, 'q') };
  for (const k of ['technology', 'role', 'level', 'cloud']) if (f[k]) { c.push(`${k}=?`); p.push(f[k]); }
  if (f.company) { c.push('company LIKE ?'); p.push(`%${f.company}%`); }
  if (f.q) { c.push('(questions LIKE ? OR rounds LIKE ?)'); p.push(`%${f.q}%`, `%${f.q}%`); }
  const page = Math.max(1, parseInt(val(sp, 'page')) || 1);
  const { rows, total, pages } = paged('interviews', c, p, page, 'created_at DESC');
  return (
    <>
      <h1>Interview experiences</h1>
      <p className="lead">Only approved experiences are listed. <Link href="/interviews/submit">Share your interview</Link></p>
      <form className="filters">
        <Input name="company" label="Company" value={f.company} />
        <Select name="technology" label="Technology" options={distinct('interviews', 'technology', W)} value={f.technology} />
        <Select name="role" label="Role" options={distinct('interviews', 'role', W)} value={f.role} />
        <Select name="level" label="Experience level" options={['Junior', 'Mid', 'Senior', 'Lead']} value={f.level} />
        <Select name="cloud" label="Cloud platform" options={['Azure', 'AWS', 'GCP', 'Multi', 'None']} value={f.cloud} />
        <Input name="q" label="Keywords" value={f.q} />
        <button type="submit">Apply filters</button>
      </form>
      <p className="meta">{total} experiences</p>
      {rows.map((r) => (
        <article className="item" key={r.id}>
          <h3>{r.role} at {r.company}</h3>
          <div className="meta"><span>{r.technology}</span><span>{r.level}</span><span>{r.cloud}</span><span>{day(r.interview_date)}</span></div>
          <p className="kv">{r.rounds}</p>
          <details open><summary>Questions asked</summary><pre>{r.questions}</pre></details>
          {r.source_url && <p className="kv"><a href={r.source_url}>Original source</a></p>}
        </article>
      ))}
      <Pager base="/interviews" sp={sp} page={page} pages={pages} />
    </>
  );
}
