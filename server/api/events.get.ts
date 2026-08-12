import { readEventsBlob } from '../utils/blobStorage';

export default defineEventHandler(async () => {
  const payload = await readEventsBlob();
  return payload ?? { scrapedAt: null, events: [] };
});
