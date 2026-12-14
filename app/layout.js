import Link from 'next/link';
import './globals.css';

export const metadata = {
  title: { default: 'TechPulse: tech news, security updates, interview experiences', template: '%s | TechPulse' },
  description: 'Security vulnerability updates, technology news and real interview experiences, refreshed automatically from public sources.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <header className="top">
          <b><Link href="/">TechPulse</Link></b>
          <Link href="/security">Security updates</Link>
          <Link href="/news">Tech news</Link>
          <Link href="/interviews">Interviews</Link>
          <Link href="/admin">Admin</Link>
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}
