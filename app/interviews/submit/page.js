import { redirect } from 'next/navigation';
import { getDb } from '../../../lib/db';
export const metadata = { title: 'Share an interview experience' };

async function submit(fd) {
  'use server';
  const g = (k, max) => String(fd.get(k) ?? '').trim().slice(0, max);
  const company = g('company', 150), role = g('role', 150), questions = g('questions', 5000);
  if (!company || !role || questions.length < 10) redirect('/interviews/submit?error=1');
  const url = g('source_url', 500);
  getDb().prepare("INSERT INTO interviews(company,role,technology,level,cloud,interview_date,rounds,questions,source_url,status) VALUES(?,?,?,?,?,?,?,?,?,'Pending')")
    .run(company, role, g('technology', 100), g('level', 20), g('cloud', 20), g('interview_date', 10), g('rounds', 3000), questions, /^https?:\/\//.test(url) ? url : '');
  redirect('/interviews/submit?ok=1');
}

export default function Submit({ searchParams: sp }) {
  return (
    <>
      <h1>Share an interview experience</h1>
      <p className="lead">Describe the rounds and the questions you were asked. An administrator reviews every submission before it is published.</p>
      {sp.ok && <p className="note">Thanks. Your experience is waiting for review.</p>}
      {sp.error && <p className="note">Company, role and at least one question are required.</p>}
      <form action={submit} className="stack">
        <label>Company<input name="company" required maxLength={150} /></label>
        <label>Role<input name="role" required maxLength={150} /></label>
        <label>Technology area<input name="technology" placeholder="Azure, Kubernetes, DevOps" maxLength={100} /></label>
        <label>Experience level<select name="level"><option value="">Not stated</option><option>Junior</option><option>Mid</option><option>Senior</option><option>Lead</option></select></label>
        <label>Cloud platform<select name="cloud"><option value="">Not stated</option><option>Azure</option><option>AWS</option><option>GCP</option><option>Multi</option><option>None</option></select></label>
        <label>Interview date<input name="interview_date" type="date" /></label>
        <label>Rounds<textarea name="rounds" rows={3} maxLength={3000} /></label>
        <label>Questions asked (one per line)<textarea name="questions" rows={6} required maxLength={5000} /></label>
        <label>Original source link (optional)<input name="source_url" type="url" maxLength={500} /></label>
        <button type="submit">Submit for review</button>
      </form>
    </>
  );
}
