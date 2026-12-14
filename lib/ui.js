import Link from 'next/link';

export const val = (sp, k) => { const v = sp?.[k]; return (Array.isArray(v) ? v[0] : v) || ''; };
export const day = (d) => (d ? String(d).slice(0, 10) : '');

export function Pager({ base, sp, page, pages }) {
  if (pages <= 1) return null;
  const href = (p) => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(sp)) if (k !== 'page' && v) q.set(k, Array.isArray(v) ? v[0] : v);
    q.set('page', p);
    return `${base}?${q}`;
  };
  return (
    <nav className="pager">
      {page > 1 && <Link href={href(page - 1)}>Previous</Link>}
      <span>Page {page} of {pages}</span>
      {page < pages && <Link href={href(page + 1)}>Next</Link>}
    </nav>
  );
}

export const Select = ({ name, label, options, value }) => (
  <label>{label}
    <select name={name} defaultValue={value}>
      <option value="">All</option>
      {options.map((o) => <option key={o} value={o}>{o}</option>)}
    </select>
  </label>
);
export const Input = ({ name, label, value, type = 'text' }) => (
  <label>{label}<input name={name} type={type} defaultValue={value} /></label>
);
