# Local & Regional Music Events Site — Design

Date: 2026-08-11

## Purpose

A public, low-traffic personal website that aggregates upcoming show listings
from a small, curated list of favorite venues by periodically scraping each
venue's public event calendar page. The site is read-only for visitors —
there are no accounts, no ticket purchasing, and no user-submitted data. All
event data is sourced by scraping; venues are not expected to provide an
API.

Starting venues:

- Regency Live — https://theregencylive.com/events
- The Pageant — https://www.thepageant.com/calendar/

Both pages were confirmed (via fetch) to be server-rendered static HTML with
no JSON API or JSON-LD backing them, so scraping means fetching HTML and
parsing it — no headless browser is needed. The Pageant's calendar is
paginated (`?sf_paged=N`); Regency Live's is a single page covering all
upcoming dates.

## Non-goals (v1)

- Ticket pricing (neither venue displays it on the listing page)
- Filtering/search/sorting UI beyond a single chronological list
- Event history, "sold out" tracking over time, or diffing between scrapes
- User accounts, submissions, or comments
- Real-time or on-demand scraping (weekly cadence is sufficient)

## Architecture

Single **Nuxt** app deployed on **Vercel**:

- **Frontend**: Nuxt pages, server-rendered. Reads the current events JSON
  and renders a single chronological list, grouped by date.
- **Scraper**: a `/server/api/cron/scrape` Nitro server route, triggered
  weekly by **Vercel Cron**. Runs each venue's scraper adapter, combines
  results, and writes them as one `events.json` file to **Vercel Blob**
  storage (full overwrite each run — see "Data refresh strategy" below).
- **Storage**: Vercel Blob holding a single JSON blob. No database — full
  weekly replacement means there's no need for querying, indexing, or
  incremental updates that would justify a relational store.
- **Notifications**: on any scrape failure (one venue or the whole run),
  sends a failure email via **Resend** to the site owner.

```
Vercel Cron (weekly, e.g. Mon 8am)
      │
      ▼
/server/api/cron/scrape (Nitro route, protected by CRON_SECRET)
      │
      ├─► scraper adapters (regencyLive.ts, pageant.ts) — each fetches HTML,
      │     parses it, returns Event[] in the common shape
      │
      ├─► orchestrator runs adapters via Promise.allSettled (isolated failures),
      │     concatenates fulfilled results, sorts by date
      │
      ├─► writes { scrapedAt, events } to Vercel Blob as events.json (full overwrite)
      │
      └─► if any adapter rejected, or the blob write fails: send failure
            email via Resend naming the failed venue(s)/error, and return a
            non-2xx status (visible in Vercel's cron/function logs)

Frontend (/)
      │
      └─► fetches events.json from Blob (cached/revalidated), renders events
            grouped by date (soonest first), with a "last updated" timestamp
            from scrapedAt. If the blob is missing or unreachable, shows
            "No events available yet" instead of erroring.
```

## Data model

```ts
interface Event {
  id: string;              // stable slug, e.g. `${venue}-${date}-${titleSlug}`
  venue: 'regency-live' | 'pageant';
  title: string;            // headliner / event name
  date: string;              // ISO date (YYYY-MM-DD)
  doorsTime?: string;        // e.g. "8:00 PM"
  showTime?: string;
  ageRestriction?: string;   // "All Ages", "18+", etc.
  genres?: string[];
  supportingActs?: string[];
  description?: string;
  status?: string;           // "On Sale Now", "Sold Out", etc.
  ticketUrl: string;
  infoUrl?: string;
  imageUrl?: string;
}
```

Fields are a union of what each starter venue provides; venue-specific
fields are optional since not every venue will populate every field.

The blob written to Vercel Blob:

```json
{ "scrapedAt": "2026-08-11T08:00:00Z", "events": [ /* Event[] */ ] }
```

## Adapter interface (extensibility)

Each venue is one module exporting a single async function that returns
`Event[]`:

```ts
// server/scrapers/regencyLive.ts
export async function scrapeRegencyLive(): Promise<Event[]> { ... }

// server/scrapers/pageant.ts  (handles its own pagination internally)
export async function scrapePageant(): Promise<Event[]> { ... }
```

The orchestrator (used by both the cron route and the manual scrape script,
see Testing below) imports and runs a registered list of these functions.
Adding a new venue later means writing one new adapter file matching this
signature and adding it to the registered list — no changes to the
orchestrator, storage, or frontend.

## Data refresh strategy

Each weekly run **fully replaces** `events.json` with whatever the venues'
pages currently show. There is no dedup, upsert, or "mark removed" logic,
and no historical record of past or cancelled events is kept. This was a
deliberate simplicity trade-off: the site only needs to reflect "what's
currently on each venue's calendar," and full replacement is the simplest
way to guarantee that.

## Scheduling & failure notification

- `vercel.json` configures a weekly Vercel Cron trigger (e.g. Monday 8am)
  hitting `GET /api/cron/scrape`.
- The route validates the request came from Vercel Cron via the
  `CRON_SECRET` environment variable (checked against the `Authorization`
  header Vercel Cron sends), rejecting unauthenticated calls.
- On any adapter failure, an email is sent via Resend to the site owner
  naming which venue(s) failed and the error, even when other venues
  succeeded — so a partial failure is never silent. Total failure (e.g. the
  Blob write itself fails) uses the same email path.
- Failed runs also return a non-2xx HTTP status so they're visible in
  Vercel's own cron/function invocation logs as a secondary signal.

## Frontend

- Single page (`/`), server-rendered, no client-side routing required.
- Events grouped by date, soonest first; each entry shows venue name,
  title, date/time, age restriction/status badge where present, and a
  ticket link button.
- A small "Last updated" timestamp sourced from the blob's `scrapedAt`.
- No filtering, search, or sorting controls in v1 — a single chronological
  list across all venues is the entire UI.
- Missing/unreachable blob data renders a "No events available yet" message
  rather than an error page.

## Error handling & testing

- **Isolation**: adapters run via `Promise.allSettled`, so one venue's
  failure (network error, or the venue changing its HTML structure enough
  that expected elements no longer match) never blocks the other venue's
  data from updating.
- **Adapter tests**: each adapter is tested against a saved HTML fixture
  committed to the repo (a snapshot of the real page), not the live site —
  fast, deterministic, and catches parsing regressions in CI. This won't
  catch a live site redesign until the fixture is refreshed, which is an
  acceptable trade-off for a low-traffic personal project relying on the
  failure-email safety net for that case.
- **Manual re-scrape**: the scraping logic (adapters + orchestrator) is a
  plain module importable both by the Nitro cron route and a small local
  script (`pnpm scrape`), so a full scrape can be run from a developer
  machine at any time — useful during development or to force-refresh data
  — without waiting for or faking the weekly cron trigger.

## Environment/config

- `CRON_SECRET` — validates Vercel Cron requests to the scrape route.
- `BLOB_READ_WRITE_TOKEN` — Vercel Blob access (provided by Vercel
  integration).
- `RESEND_API_KEY` — for failure notification emails.
- Failure notification recipient address — the site owner's email.
