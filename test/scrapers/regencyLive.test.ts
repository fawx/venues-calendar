import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseRegencyLiveHtml } from '../../server/scrapers/regencyLive';

const fixtureHtml = readFileSync(join(__dirname, '../fixtures/regency-live.html'), 'utf-8');
const now = new Date(Date.UTC(2026, 7, 11)); // Aug 11, 2026

describe('parseRegencyLiveHtml', () => {
  it('extracts all events from the fixture page', () => {
    expect(parseRegencyLiveHtml(fixtureHtml, now)).toHaveLength(19);
  });

  it('parses the first event with all expected fields', () => {
    const [first] = parseRegencyLiveHtml(fixtureHtml, now);
    expect(first).toMatchObject({
      id: 'regency-live-2026-08-28-lefty-gunplay',
      venue: 'regency-live',
      title: 'LEFTY GUNPLAY',
      date: '2026-08-28',
      doorsTime: '8PM',
      showTime: '9PM',
      ageRestriction: 'ALL AGES',
      ticketUrl: 'https://app.opendate.io/e/lefty-gunplay-did-this-for-me-tour-august-28-2026-715735',
    });
    expect(first.description).toContain('Grammy-winning');
  });

  it('handles the combined "DOORS & SHOW" time format', () => {
    const events = parseRegencyLiveHtml(fixtureHtml, now);
    const combined = events.find((e) => e.title.includes('2000'));
    expect(combined?.doorsTime).toBe('9PM');
    expect(combined?.showTime).toBe('9PM');
  });

  it('handles a lowercase day abbreviation in the source markup', () => {
    const events = parseRegencyLiveHtml(fixtureHtml, now);
    const theFaint = events.find((e) => e.title === 'THE FAINT');
    expect(theFaint?.date).toBe('2026-10-30');
  });

  it('gives every event a ticket URL and a valid ISO date', () => {
    for (const event of parseRegencyLiveHtml(fixtureHtml, now)) {
      expect(event.ticketUrl).toMatch(/^https:\/\/app\.opendate\.io\/e\//);
      expect(event.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });
});
