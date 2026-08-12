import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parsePageantHtml, scrapePageant } from '../../server/scrapers/pageant';

function fixture(name: string): string {
  return readFileSync(join(__dirname, '../fixtures', name), 'utf-8');
}

describe('parsePageantHtml', () => {
  it('extracts all events from a page', () => {
    expect(parsePageantHtml(fixture('pageant-page-1.html'))).toHaveLength(15);
  });

  it('parses the first event with all expected fields', () => {
    const [first] = parsePageantHtml(fixture('pageant-page-1.html'));
    expect(first).toMatchObject({
      id: 'pageant-2026-08-14-the-marvelous-miss-gender-starring-bosco',
      venue: 'pageant',
      title: 'The Marvelous Miss Gender starring BOSCO',
      date: '2026-08-14',
      status: 'On Sale Now',
      supportingActs: ['Irene The Alien'],
    });
    expect(first.ticketUrl).toContain('ticketmaster.com');
  });

  it('falls back to the info URL as the ticket URL for sold-out shows with no buy link', () => {
    const events = parsePageantHtml(fixture('pageant-page-1.html'));
    const soldOut = events.find((e) => e.status === 'Sold Out');
    expect(soldOut).toBeDefined();
    expect(soldOut?.ticketUrl).toBe(soldOut?.infoUrl);
  });

  it('leaves supportingActs undefined when there are no openers', () => {
    const events = parsePageantHtml(fixture('pageant-page-1.html'));
    const noOpeners = events.find((e) => e.title === 'TopOppGen');
    expect(noOpeners?.supportingActs).toBeUndefined();
  });

  it('returns an empty array for a page past the end of the calendar', () => {
    expect(parsePageantHtml(fixture('pageant-page-empty.html'))).toEqual([]);
  });
});

describe('scrapePageant', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        if (url === 'https://www.thepageant.com/calendar/') {
          return new Response(fixture('pageant-page-1.html'));
        }
        if (url === 'https://www.thepageant.com/calendar/?sf_paged=2') {
          return new Response(fixture('pageant-page-2.html'));
        }
        return new Response(fixture('pageant-page-empty.html'));
      })
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('paginates until it hits an empty page and combines all events', async () => {
    const events = await scrapePageant();
    expect(events).toHaveLength(30);
  });
});
