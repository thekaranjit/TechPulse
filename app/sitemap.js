export default function sitemap() {
  const base = process.env.SITE_URL || 'http://localhost:3000';
  return ['', '/security', '/news', '/interviews'].map((p) => ({ url: base + p, lastModified: new Date() }));
}
