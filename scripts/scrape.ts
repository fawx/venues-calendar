import { runAllScrapers } from '../server/scrapers/orchestrator';
import { writeEventsBlob } from '../server/utils/blobStorage';

async function main() {
  const { events, failures } = await runAllScrapers();
  console.log(`Scraped ${events.length} events.`);
  if (failures.length > 0) {
    console.error('Failures:', failures);
  }
  await writeEventsBlob({ scrapedAt: new Date().toISOString(), events });
  console.log('Wrote events.json to Vercel Blob.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
