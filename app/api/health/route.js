import { getDb } from '../../../lib/db';
export const dynamic = 'force-dynamic';
export function GET() {
  const d = getDb();
  const c = (t) => d.prepare(`SELECT COUNT(*) c FROM ${t}`).get().c;
  return Response.json({ status: 'ok', vulnerabilities: c('vulnerabilities'), news: c('news'), interviews: c('interviews') });
}
