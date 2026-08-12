import type { Event } from './types';
import { scrapeRegencyLive } from './regencyLive';
import { scrapePageant } from './pageant';

export interface ScraperAdapter {
  venue: string;
  scrape: () => Promise<Event[]>;
}

export const SCRAPER_ADAPTERS: ScraperAdapter[] = [
  { venue: 'regency-live', scrape: scrapeRegencyLive },
  { venue: 'pageant', scrape: scrapePageant },
];

export interface ScrapeFailure {
  venue: string;
  error: string;
}

export interface ScrapeRunResult {
  events: Event[];
  failures: ScrapeFailure[];
}

export async function runAllScrapers(adapters: ScraperAdapter[] = SCRAPER_ADAPTERS): Promise<ScrapeRunResult> {
  const settled = await Promise.allSettled(adapters.map((adapter) => adapter.scrape()));
  const events: Event[] = [];
  const failures: ScrapeFailure[] = [];

  settled.forEach((result, index) => {
    const venue = adapters[index].venue;
    if (result.status === 'fulfilled') {
      events.push(...result.value);
    } else {
      const error = result.reason instanceof Error ? result.reason.message : String(result.reason);
      failures.push({ venue, error });
    }
  });

  events.sort((a, b) => a.date.localeCompare(b.date));
  return { events, failures };
}
