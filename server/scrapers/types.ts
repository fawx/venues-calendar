export interface Event {
  id: string;
  venue: 'regency-live' | 'pageant';
  title: string;
  date: string; // ISO date, YYYY-MM-DD
  doorsTime?: string;
  showTime?: string;
  ageRestriction?: string;
  genres?: string[];
  supportingActs?: string[];
  description?: string;
  status?: string;
  ticketUrl: string;
  infoUrl?: string;
  imageUrl?: string;
}

export interface EventsPayload {
  scrapedAt: string | null;
  events: Event[];
}
