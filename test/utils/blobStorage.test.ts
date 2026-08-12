import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@vercel/blob', () => ({
  put: vi.fn(),
  list: vi.fn(),
}));

import { put, list } from '@vercel/blob';
import { writeEventsBlob, readEventsBlob } from '../../server/utils/blobStorage';

describe('blobStorage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('writes the payload as JSON to a fixed, overwritable blob path', async () => {
    const payload = { scrapedAt: '2026-08-11T00:00:00.000Z', events: [] };
    await writeEventsBlob(payload);
    expect(put).toHaveBeenCalledWith(
      'events.json',
      JSON.stringify(payload),
      expect.objectContaining({ access: 'public', addRandomSuffix: false, allowOverwrite: true })
    );
  });

  it('returns null when no blob exists yet', async () => {
    (list as any).mockResolvedValue({ blobs: [] });
    expect(await readEventsBlob()).toBeNull();
  });

  it('fetches and parses the blob when one exists', async () => {
    (list as any).mockResolvedValue({
      blobs: [{ pathname: 'events.json', url: 'https://blob.example/events.json' }],
    });
    const payload = { scrapedAt: '2026-08-11T00:00:00.000Z', events: [] };
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: true, json: async () => payload })
    );
    expect(await readEventsBlob()).toEqual(payload);
    vi.unstubAllGlobals();
  });
});
