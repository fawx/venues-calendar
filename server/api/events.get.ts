import { readEventsBlob } from '../utils/blobStorage';
import type { EventsPayload } from '../scrapers/types';

export default defineEventHandler(async (): Promise<EventsPayload> => {
  const payload = await readEventsBlob();
  return payload ?? { scrapedAt: null, events: [] };
});
