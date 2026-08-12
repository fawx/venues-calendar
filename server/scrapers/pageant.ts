import * as cheerio from 'cheerio';
import type { Event } from './types';
import { isoDateFromFullMonthName } from './dateUtils';

const PAGEANT_CALENDAR_URL = 'https://www.thepageant.com/calendar/';
const MAX_PAGES = 30;

export async function scrapePageant(): Promise<Event[]> {
  const events: Event[] = [];

  for (let page = 1; page <= MAX_PAGES; page++) {
    const url = page === 1 ? PAGEANT_CALENDAR_URL : `${PAGEANT_CALENDAR_URL}?sf_paged=${page}`;
    const res = await fetch(url);
    if (!res.ok) {
      throw new Error(`Pageant fetch failed on page ${page}: ${res.status} ${res.statusText}`);
    }
    const pageEvents = parsePageantHtml(await res.text());
    if (pageEvents.length === 0) break;
    events.push(...pageEvents);
  }

  return events;
}

export function parsePageantHtml(html: string): Event[] {
  const $ = cheerio.load(html);
  const events: Event[] = [];

  $('.event-item').each((_, el) => {
    const item = $(el);
    const day = item.find('.event-date .day').first().text().trim();
    const month = item.find('.event-date.top p').first().text().trim();
    const year = item.find('.event-year').first().text().trim();
    const title = item.find('.artist-name h3').first().text().trim();
    if (!day || !month || !year || !title) return;

    const infoUrl = item.find('a.more-info').first().attr('href');
    const ticketUrl = item.find('a.buy-ticket').first().attr('href') ?? infoUrl;
    if (!ticketUrl) return;

    const status = item.find('.status-bar p').first().text().trim() || undefined;
    const supportingActs = item
      .find('.openers span[role="heading"]')
      .map((_, span) => $(span).text().trim())
      .get()
      .filter(Boolean);
    const imageUrl = item.find('.event-image img').first().attr('src');

    const date = isoDateFromFullMonthName(month, Number(day), Number(year));
    const titleSlug = title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

    events.push({
      id: `pageant-${date}-${titleSlug}`,
      venue: 'pageant',
      title,
      date,
      status,
      supportingActs: supportingActs.length > 0 ? supportingActs : undefined,
      ticketUrl,
      infoUrl,
      imageUrl,
    });
  });

  return events;
}
