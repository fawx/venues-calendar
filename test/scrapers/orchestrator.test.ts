import { describe, it, expect } from 'vitest';
import { runAllScrapers, type ScraperAdapter } from '../../server/scrapers/orchestrator';
import type { Event } from '../../server/scrapers/types';

function makeEvent(id: string, date: string): Event {
  return { id, venue: 'regency-live', title: id, date, ticketUrl: 'https://example.com' };
}

describe('runAllScrapers', () => {
  it('combines and sorts events from all successful adapters', async () => {
    const adapters: ScraperAdapter[] = [
      { venue: 'a', scrape: async () => [makeEvent('a2', '2026-09-01'), makeEvent('a1', '2026-08-01')] },
      { venue: 'b', scrape: async () => [makeEvent('b1', '2026-08-15')] },
    ];
    const { events, failures } = await runAllScrapers(adapters);
    expect(events.map((e) => e.id)).toEqual(['a1', 'b1', 'a2']);
    expect(failures).toEqual([]);
  });

  it('isolates a failing adapter and still returns the others\' events', async () => {
    const adapters: ScraperAdapter[] = [
      { venue: 'good', scrape: async () => [makeEvent('g1', '2026-08-01')] },
      {
        venue: 'bad',
        scrape: async () => {
          throw new Error('site changed structure');
        },
      },
    ];
    const { events, failures } = await runAllScrapers(adapters);
    expect(events.map((e) => e.id)).toEqual(['g1']);
    expect(failures).toEqual([{ venue: 'bad', error: 'site changed structure' }]);
  });
});
