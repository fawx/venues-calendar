import { put, list } from '@vercel/blob';
import type { Event } from '../scrapers/types';

export interface EventsPayload {
  scrapedAt: string;
  events: Event[];
}

const BLOB_PATHNAME = 'events.json';

export async function writeEventsBlob(payload: EventsPayload): Promise<void> {
  await put(BLOB_PATHNAME, JSON.stringify(payload), {
    access: 'public',
    contentType: 'application/json',
    addRandomSuffix: false,
    allowOverwrite: true,
  });
}

export async function readEventsBlob(): Promise<EventsPayload | null> {
  const { blobs } = await list({ prefix: BLOB_PATHNAME, limit: 1 });
  const blob = blobs.find((b) => b.pathname === BLOB_PATHNAME);
  if (!blob) return null;

  const res = await fetch(blob.url, { cache: 'no-store' });
  if (!res.ok) return null;
  return (await res.json()) as EventsPayload;
}
