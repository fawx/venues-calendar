import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { ScraperAdapter } from '../../server/scrapers/orchestrator';

vi.mock('../../server/utils/blobStorage', () => ({
  writeEventsBlob: vi.fn(),
}));
vi.mock('../../server/utils/notify', () => ({
  sendScrapeFailureEmail: vi.fn(),
}));

import { handleCronScrape } from '../../server/utils/handleCronScrape';
import { writeEventsBlob } from '../../server/utils/blobStorage';
import { sendScrapeFailureEmail } from '../../server/utils/notify';

describe('handleCronScrape', () => {
  const goodAdapter: ScraperAdapter = {
    venue: 'regency-live',
    scrape: async () => [
      { id: '1', venue: 'regency-live', title: 'Show', date: '2026-08-01', ticketUrl: 'https://x' },
    ],
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('rejects a request without the correct bearer secret', async () => {
    const result = await handleCronScrape('Bearer wrong', 'right-secret', [goodAdapter]);
    expect(result.statusCode).toBe(401);
    expect(writeEventsBlob).not.toHaveBeenCalled();
  });

  it('writes the blob and returns 200 when all adapters succeed', async () => {
    const result = await handleCronScrape('Bearer right-secret', 'right-secret', [goodAdapter]);
    expect(result.statusCode).toBe(200);
    expect(result.body.scraped).toBe(1);
    expect(writeEventsBlob).toHaveBeenCalledWith(
      expect.objectContaining({
        events: expect.arrayContaining([expect.objectContaining({ id: '1' })]),
      })
    );
    expect(sendScrapeFailureEmail).not.toHaveBeenCalled();
  });

  it('still writes the blob but returns 207 and emails when a venue fails', async () => {
    const badAdapter: ScraperAdapter = {
      venue: 'pageant',
      scrape: async () => {
        throw new Error('boom');
      },
    };
    const result = await handleCronScrape('Bearer right-secret', 'right-secret', [goodAdapter, badAdapter]);
    expect(result.statusCode).toBe(207);
    expect(writeEventsBlob).toHaveBeenCalled();
    expect(sendScrapeFailureEmail).toHaveBeenCalledWith([{ venue: 'pageant', error: 'boom' }]);
  });

  it('treats a total silent failure (zero events, zero per-venue failures) as a failure', async () => {
    const emptyAdapterA: ScraperAdapter = {
      venue: 'regency-live',
      scrape: async () => [],
    };
    const emptyAdapterB: ScraperAdapter = {
      venue: 'pageant',
      scrape: async () => [],
    };
    const result = await handleCronScrape('Bearer right-secret', 'right-secret', [emptyAdapterA, emptyAdapterB]);
    expect(result.statusCode).toBe(207);
    expect(writeEventsBlob).toHaveBeenCalledWith(expect.objectContaining({ events: [] }));
    expect(sendScrapeFailureEmail).toHaveBeenCalledWith([
      { venue: 'all', error: 'Scrape completed with zero events across all venues — selectors may be stale' },
    ]);
  });
});
