# TechPulse (local test build)

Technology news, security vulnerability updates and interview experiences. This is a lean local build of the architecture in the TechPulse blueprint: one Next.js (App Router) process serves server-rendered pages, runs an in-process ingestion scheduler, and stores data in SQLite.

## Run it

Requires Node.js 20 or newer.

```bash
npm install
npm run dev        # http://localhost:3000
```

The scheduler starts with the server: the first sync runs about 5 seconds after startup, then every 30 minutes. Open http://localhost:3000/admin to run a source manually, disable a source, view sync logs and approve interview submissions.

Production-style run: `npm run build && npm start`.

## Settings (environment variables, all optional)

| Variable | Default | Purpose |
|---|---|---|
| ENABLE_SCHEDULER | true | Set to false to stop background syncs |
| SYNC_MINUTES | 30 | Interval between sync rounds |
| SITE_URL | http://localhost:3000 | Base URL used in robots.txt and sitemap.xml |

## What is included

| Area | Where |
|---|---|
| Home (stats, search, featured updates) | app/page.js |
| Security updates with filters and pagination | app/security/page.js |
| Technology news with filters | app/news/page.js |
| Interview experiences, submit form (Pending until approved) | app/interviews/ |
| Cross-domain search | app/search/page.js |
| Admin: sources, sync logs, re-run, enable/disable, moderation | app/admin/page.js |
| Health endpoint | GET /api/health |
| SEO basics (metadata, robots.txt, sitemap.xml, noindex on admin) | app/layout.js, robots.js, sitemap.js |
| Database schema and seed data | lib/db.js |
| Ingestion pipeline, connectors, lock, circuit breaker, scheduler | lib/ingest.js, instrumentation.js |

## Data sources (official feeds and APIs only)

CISA Known Exploited Vulnerabilities (JSON), GitHub Security Advisories (REST, unauthenticated, rate limited), and RSS/Atom feeds from AWS News Blog, GitHub Blog, Kubernetes Blog, CNCF Blog, Microsoft Azure Blog and Google Security Blog. Add a source by adding an entry to SOURCES in lib/db.js; for a new feed it needs only a type of feed, a vendor, a category and a URL. Verify each source's terms and current URL before relying on it. If a feed URL changes, the Admin page shows the failure and the source disables itself after 5 consecutive failures.

## How ingestion works

1. The scheduler (or the Admin Run sync button) calls runSync(sourceKey).
2. A per-source in-memory lock prevents overlapping runs, and a sync_jobs row records the start.
3. The connector fetches the feed, normalises each item and inserts new rows with INSERT OR IGNORE on (source, external_id), so reruns are idempotent.
4. The job row is closed with fetched and inserted counts, or with the error text on failure.

Pages only read from the database; nothing calls external sites while a user loads a page.

## Interview experiences

The seed data is demo content. Submissions from the form are stored as Pending and appear only after approval in Admin. Add other community sources (Reddit Data API, GitHub Discussions) as connectors that insert Pending rows, keeping a link, short excerpt and attribution.

## Moving to Azure

| Local | Azure |
|---|---|
| SQLite file in data/ | Azure SQL Database: replace lib/db.js with a repository using the mssql package and Entra (managed identity) auth, and run the schema from the blueprint |
| Environment variables | App Service application settings with Key Vault references |
| In-memory sync lock | Database lease row or sp_getapplock (needed if more than one instance runs) |
| npm run build + npm start | Zip deploy to App Service Linux with startup command npm start, via Azure DevOps |
| No admin login | App Service Authentication or Microsoft Entra ID before exposing /admin |

SQLite and the in-memory lock are suitable for one local process only.

## Not included in this build

Detail pages per item, product-type and technology filters on security updates, rate limiting, authentication, automated tests, Reddit and GitHub Discussions connectors, JSON-LD structured data, Application Insights, and the Azure DevOps pipeline and Bicep files (see the blueprint doc for those designs).

## Troubleshooting

- better-sqlite3 install fails: use Node 20 or 22 (LTS) so a prebuilt binary downloads; otherwise install build tools for your OS.
- A source shows Failed in sync jobs: open the error column. Corporate proxies and blocked outbound access are the usual cause.
- Reset all data: stop the server and delete the data folder.
