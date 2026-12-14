import { getDb } from '../../lib/db';
import { val, day } from '../../lib/ui';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Search' };

export default function Search({ searchParams: sp }) {
  const d = getDb();
  const q = val(sp, 'q').slice(0, 100), like = `%${q}%`;
  const v = q ? d.prepare('SELECT * FROM vulnerabilities WHERE title LIKE ? OR cve_id LIKE ? OR product LIKE ? ORDER BY published_at DESC LIMIT 8').all(like, like, like) : [];
  const n = q ? d.prepare('SELECT * FROM news WHERE title LIKE ? OR summary LIKE ? ORDER BY published_at DESC LIMIT 8').all(like, like) : [];
  const i = q ? d.prepare("SELECT * FROM interviews WHERE status='Approved' AND (questions LIKE ? OR role LIKE ? OR company LIKE ?) LIMIT 8").all(like, like, like) : [];
  return (
    <>
      <h1>Search results for {q}</h1>
      <h2>Security updates ({v.length})</h2>
      {v.map((x) => <div className="item" key={x.id}><h3><a href={x.url}>{x.title}</a></h3><div className="meta"><span>{x.cve_id}</span><span>{x.severity}</span><span>{day(x.published_at)}</span></div></div>)}
      <h2>Technology news ({n.length})</h2>
      {n.map((x) => <div className="item" key={x.id}><h3><a href={x.url}>{x.title}</a></h3><div className="meta"><span>{x.category}</span><span>{day(x.published_at)}</span></div></div>)}
      <h2>Interview experiences ({i.length})</h2>
      {i.map((x) => <div className="item" key={x.id}><h3>{x.role} at {x.company}</h3><div className="meta"><span>{x.technology}</span></div></div>)}
    </>
  );
}
