import { describe, it, expect, vi, beforeEach } from 'vitest';

const sendMock = vi.fn();
vi.mock('resend', () => ({
  Resend: vi.fn().mockImplementation(function() { return { emails: { send: sendMock } }; }),
}));

import { sendScrapeFailureEmail } from '../../server/utils/notify';

describe('sendScrapeFailureEmail', () => {
  beforeEach(() => {
    sendMock.mockClear();
    process.env.RESEND_API_KEY = 'test-key';
    process.env.SCRAPE_ALERT_EMAIL = 'owner@example.com';
  });

  it('sends an email listing each failed venue', async () => {
    await sendScrapeFailureEmail([{ venue: 'pageant', error: 'timeout' }]);
    expect(sendMock).toHaveBeenCalledWith(
      expect.objectContaining({
        to: 'owner@example.com',
        subject: expect.stringContaining('1 venue'),
        text: expect.stringContaining('pageant: timeout'),
      })
    );
  });

  it('skips sending when RESEND_API_KEY is not configured', async () => {
    delete process.env.RESEND_API_KEY;
    await sendScrapeFailureEmail([{ venue: 'pageant', error: 'timeout' }]);
    expect(sendMock).not.toHaveBeenCalled();
  });

  it('does not throw when Resend itself fails to send', async () => {
    sendMock.mockRejectedValueOnce(new Error('Resend API down'));
    await expect(
      sendScrapeFailureEmail([{ venue: 'pageant', error: 'timeout' }])
    ).resolves.toBeUndefined();
  });
});
