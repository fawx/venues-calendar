import * as cheerio from 'cheerio';
import type { Event } from './types';
import { inferIsoDateFromAbbrMonth } from './dateUtils';

const REGENCY_LIVE_URL = 'https://theregencylive.com/events';

const HEADER_PATTERN = /[A-Za-z]{3,5}\s*\/\s*([A-Za-z]{3,5})\s+(\d{1,2})\s*-\s*(.+?)\s+DOORS/i;
const TIME_PATTERN = /DOORS(?:\s*&\s*SHOW)?:\s*([\d:]{1,5}\s*[AP]M)(?:\s*\|\s*SHOW:\s*([\d:]{1,5}\s*[AP]M))?/i;
const AGE_PATTERN = /\b(ALL AGES|\d{1,2}\+)(?=\s|$)/i;

export async function scrapeRegencyLive(now: Date = new Date()): Promise<Event[]> {
  const res = await fetch(REGENCY_LIVE_URL);
  if (!res.ok) {
    throw new Error(`Regency Live fetch failed: ${res.status} ${res.statusText}`);
  }
  return parseRegencyLiveHtml(await res.text(), now);
}

// cheerio's .text() concatenates text nodes with no separator, so adjacent
// sibling elements glue into one word (e.g. a title <div> immediately
// followed by a doors-time <div> reads as "GUNPLAYDOORS"). This walks the
// tree and inserts a space around every element's contents so the regexes
// below see the same word boundaries a browser would render visually.
function textWithSpacing($: cheerio.CheerioAPI, $el: cheerio.Cheerio<any>): string {
  let text = '';
  $el.contents().each((_, node) => {
    if (node.type === 'text') {
      text += (node as any).data ?? '';
    } else if (node.type === 'tag') {
      text += ` ${textWithSpacing($, $(node))} `;
    }
  });
  return text;
}

export function parseRegencyLiveHtml(html: string, now: Date = new Date()): Event[] {
  const $ = cheerio.load(html);
  const events: Event[] = [];

  $('a[href*="app.opendate.io/e/"]').each((_, anchorEl) => {
    const anchor = $(anchorEl);
    const ticketUrl = anchor.attr('href');
    if (!ticketUrl) return;

    // The site builder generates non-semantic class names that change on
    // every publish, so we anchor on the ticket link itself and read its
    // grandparent container's text rather than relying on any class.
    const card = anchor.parent().parent();
    const rawText = textWithSpacing($, card).replace(/\s+/g, ' ').trim();
    const text = rawText.replace(/\s*GET TICKETS\s*$/i, '').trim();

    const headerMatch = text.match(HEADER_PATTERN);
    if (!headerMatch) return;
    const [, monthAbbr, dayNum, title] = headerMatch;

    const timeMatch = text.match(TIME_PATTERN);
    const doorsTime = timeMatch?.[1];
    const showTime = timeMatch?.[2] ?? timeMatch?.[1];

    const ageMatch = text.match(AGE_PATTERN);
    const ageRestriction = ageMatch?.[1];

    // Genre tags and the free-text blurb run together with no reliable
    // delimiter (e.g. "Rap Fresh off a Grammy-winning run..."), so we keep
    // everything after the age marker as one description rather than
    // guessing at a genre/prose boundary.
    const description = ageMatch
      ? text.slice(text.indexOf(ageMatch[0]) + ageMatch[0].length).trim()
      : undefined;

    const date = inferIsoDateFromAbbrMonth(monthAbbr, Number(dayNum), now);
    const titleSlug = title
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

    events.push({
      id: `regency-live-${date}-${titleSlug}`,
      venue: 'regency-live',
      title: title.trim(),
      date,
      doorsTime,
      showTime,
      ageRestriction,
      description,
      ticketUrl,
    });
  });

  return events;
}
