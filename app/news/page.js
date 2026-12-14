import { getDb, paged, distinct } from '../../lib/db';
import { Pager, Select, Input, val, day } from '../../lib/ui';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Technology news', description: 'Announcements from Azure, AWS, Google, GitHub, Kubernetes and CNCF, with links to the original articles.' };

export default function News({ searchParams: sp }) {
  getDb();
  const c = [], p = [];
  const f = { category: val(sp, 'category'), vendor: val(sp, 'vendor'), from: val(sp, 'from'), to: val(sp, 'to'), q: val(sp, 'q') };
  if (f.category) { c.push('category=?'); p.push(f.category); }
  if (f.vendor) { c.push('vendor=?'); p.push(f.vendor); }
  if (f.from) { c.push('published_at>=?'); p.push(f.from); }
  if (f.to) { c.push('published_at<=?'); p.push(f.to + 'T23:59:59Z'); }
  if (f.q) { c.push('(title LIKE ? OR summary LIKE ?)'); p.push(`%${f.q}%`, `%${f.q}%`); }
  const page = Math.max(1, parseInt(val(sp, 'page')) || 1);
  const { rows, total, pages } = paged('news', c, p, page);
  return (
    <>
      <h1>Technology news</h1>
      <form className="filters">
        <Select name="category" label="Category" options={distinct('news', 'category')} value={f.category} />
        <Select name="vendor" label="Vendor" options={distinct('news', 'vendor')} value={f.vendor} />
        <Input name="from" label="From" type="date" value={f.from} />
        <Input name="to" label="To" type="date" value={f.to} />
        <Input name="q" label="Keywords" value={f.q} />
        <button type="submit">Apply filters</button>
      </form>
      <p className="meta">{total} articles</p>
      {rows.length === 0 && <p className="note">No articles yet. Run a sync from Admin.</p>}
      {rows.map((a) => (
        <article className="item" key={a.id}>
          <h3><a href={a.url}>{a.title}</a></h3>
          <div className="meta"><span>{a.category}</span><span>{a.vendor}</span><span>{day(a.published_at)}</span></div>
          <p className="kv">{a.summary}</p>
        </article>
      ))}
      <Pager base="/news" sp={sp} page={page} pages={pages} />
    </>
  );
}
