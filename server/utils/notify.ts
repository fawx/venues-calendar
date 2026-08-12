import { Resend } from 'resend';
import type { ScrapeFailure } from '../scrapers/orchestrator';

export async function sendScrapeFailureEmail(failures: ScrapeFailure[]): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  const recipient = process.env.SCRAPE_ALERT_EMAIL;

  if (!apiKey || !recipient) {
    console.error('Skipping failure email: RESEND_API_KEY or SCRAPE_ALERT_EMAIL not set', failures);
    return;
  }

  const resend = new Resend(apiKey);
  const lines = failures.map((f) => `- ${f.venue}: ${f.error}`).join('\n');

  // The blob write already succeeded by the time this runs (see Task 8's
  // handleCronScrape), so a Resend outage should only cost the alert
  // itself, not surface as an unhandled rejection to the caller.
  try {
    await resend.emails.send({
      from: 'Music Events Scraper <alerts@resend.dev>',
      to: recipient,
      subject: `Music events scrape failed for ${failures.length} venue(s)`,
      text: `The following venues failed to scrape:\n\n${lines}`,
    });
  } catch (err) {
    console.error('Failed to send scrape failure email', err, failures);
  }
}
