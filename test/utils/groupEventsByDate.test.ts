import { describe, it, expect } from 'vitest';
import { groupEventsByDate } from '../../app/utils/groupEventsByDate';
import type { Event } from '../../server/scrapers/types';

function makeEvent(id: string, date: string): Event {
  return { id, venue: 'pageant', title: id, date, ticketUrl: 'https://example.com' };
}

describe('groupEventsByDate', () => {
  it('groups events sharing a date together and sorts groups chronologically', () => {
    const groups = groupEventsByDate([
      makeEvent('c', '2026-09-01'),
      makeEvent('a', '2026-08-01'),
      makeEvent('b', '2026-08-01'),
    ]);
    expect(groups).toEqual([
      {
        date: '2026-08-01',
        events: [expect.objectContaining({ id: 'a' }), expect.objectContaining({ id: 'b' })],
      },
      { date: '2026-09-01', events: [expect.objectContaining({ id: 'c' })] },
    ]);
  });

  it('returns an empty array for no events', () => {
    expect(groupEventsByDate([])).toEqual([]);
  });
});
