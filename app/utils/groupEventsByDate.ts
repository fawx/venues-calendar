import type { Event } from '../../server/scrapers/types';

export interface EventGroup {
  date: string;
  events: Event[];
}

export function groupEventsByDate(events: Event[]): EventGroup[] {
  const byDate = new Map<string, Event[]>();
  for (const event of events) {
    const group = byDate.get(event.date) ?? [];
    group.push(event);
    byDate.set(event.date, group);
  }
  return [...byDate.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, dateEvents]) => ({ date, events: dateEvents }));
}
