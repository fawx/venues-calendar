import { runAllScrapers, SCRAPER_ADAPTERS, type ScraperAdapter, type ScrapeFailure } from '../scrapers/orchestrator';
import { writeEventsBlob } from './blobStorage';
import { sendScrapeFailureEmail } from './notify';

export interface CronScrapeResult {
  statusCode: number;
  body: { scraped: number; failures: ScrapeFailure[] };
}

export async function handleCronScrape(
  providedAuthHeader: string | undefined,
  expectedSecret: string | undefined,
  adapters: ScraperAdapter[] = SCRAPER_ADAPTERS
): Promise<CronScrapeResult> {
  if (!expectedSecret || providedAuthHeader !== `Bearer ${expectedSecret}`) {
    return { statusCode: 401, body: { scraped: 0, failures: [{ venue: 'auth', error: 'Unauthorized' }] } };
  }

  const { events, failures } = await runAllScrapers(adapters);

  if (events.length === 0 && failures.length === 0) {
    failures.push({ venue: 'all', error: 'Scrape completed with zero events across all venues — selectors may be stale' });
  }

  await writeEventsBlob({ scrapedAt: new Date().toISOString(), events });

  if (failures.length > 0) {
    await sendScrapeFailureEmail(failures);
  }

  return {
    statusCode: failures.length > 0 ? 207 : 200,
    body: { scraped: events.length, failures },
  };
}
