import { handleCronScrape } from '../../utils/handleCronScrape';

export default defineEventHandler(async (event) => {
  const result = await handleCronScrape(getHeader(event, 'authorization'), process.env.CRON_SECRET);
  setResponseStatus(event, result.statusCode);
  return result.body;
});
