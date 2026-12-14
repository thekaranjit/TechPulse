import { revalidatePath } from 'next/cache';
import { getDb } from '../../lib/db';
import { runSync } from '../../lib/ingest';
import { day } from '../../lib/ui';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Admin', robots: { index: false } };

async function act(fd) {
  'use server';
  const d = getDb(), a = String(fd.get('a')), id = String(fd.get('id'));
  if (a === 'sync') runSync(id); // runs in the background, not awaited
  if (a === 'toggle') d.prepare('UPDATE sources SET enabled=1-enabled, failures=0 WHERE key=?').run(id);
  if (a === 'approve' || a === 'reject') d.prepare('UPDATE interviews SET status=? WHERE id=?').run(a === 'approve' ? 'Approved' : 'Rejected', Number(id));
  revalidatePath('/admin');
}

const Btn = ({ a, id, children, alt }) => (
  <form action={act} style={{ display: 'inline' }}><input type="hidden" name="id" value={id} /><button name="a" value={a} className={alt ? 'alt' : ''}>{children}</button></form>
);

export default function Admin() {
  const d = getDb();
  const sources = d.prepare('SELECT * FROM sources').all();
  const jobs = d.prepare('SELECT * FROM sync_jobs ORDER BY id DESC LIMIT 15').all();
  const pending = d.prepare("SELECT * FROM interviews WHERE status='Pending' ORDER BY id").all();
  return (
    <>
      <h1>Admin</h1>
      <p className="note">Local testing only: this page has no login. Protect it with Microsoft Entra ID before deploying.</p>
      <h2>Sources</h2>
      <table>
        <thead><tr><th>Source</th><th>Status</th><th>Last success</th><th>Failures</th><th /></tr></thead>
        <tbody>{sources.map((s) => (
          <tr key={s.key}><td>{s.name}</td><td>{s.enabled ? 'Enabled' : 'Disabled'}</td><td>{s.last_success ? s.last_success.slice(0, 16) : 'Never'}</td><td>{s.failures}</td>
            <td><Btn a="sync" id={s.key}>Run sync</Btn> <Btn a="toggle" id={s.key} alt>{s.enabled ? 'Disable' : 'Enable'}</Btn></td></tr>
        ))}</tbody>
      </table>
      <h2>Recent sync jobs</h2>
      <table>
        <thead><tr><th>Source</th><th>Started</th><th>Status</th><th>Fetched</th><th>New</th><th>Error</th></tr></thead>
        <tbody>{jobs.map((j) => <tr key={j.id}><td>{j.source}</td><td>{j.started_at?.slice(0, 19)}</td><td>{j.status}</td><td>{j.fetched}</td><td>{j.inserted}</td><td>{j.error}</td></tr>)}</tbody>
      </table>
      <p className="meta">Reload the page to see new job results.</p>
      <h2>Interview submissions awaiting review ({pending.length})</h2>
      {pending.map((r) => (
        <div className="item" key={r.id}>
          <h3>{r.role} at {r.company}</h3>
          <div className="meta"><span>{r.technology}</span><span>{r.level}</span><span>{day(r.created_at)}</span></div>
          <pre>{r.questions}</pre>
          <Btn a="approve" id={r.id}>Approve</Btn> <Btn a="reject" id={r.id} alt>Reject</Btn>
        </div>
      ))}
    </>
  );
}
