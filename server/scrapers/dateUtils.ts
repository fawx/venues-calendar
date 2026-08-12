const MONTH_ABBREVIATIONS: Record<string, number> = {
  JAN: 0, FEB: 1, MAR: 2, APR: 3, MAY: 4, JUN: 5,
  JUL: 6, AUG: 7, SEP: 8, SEPT: 8, OCT: 9, NOV: 10, DEC: 11,
};

const MONTH_NAMES: Record<string, number> = {
  january: 0, february: 1, march: 2, april: 3, may: 4, june: 5,
  july: 6, august: 7, september: 8, october: 9, november: 10, december: 11,
};

export function isoDateFromYearMonthDay(year: number, month: number, day: number): string {
  return new Date(Date.UTC(year, month, day)).toISOString().slice(0, 10);
}

export function inferIsoDateFromAbbrMonth(monthAbbr: string, day: number, now: Date): string {
  const month = MONTH_ABBREVIATIONS[monthAbbr.toUpperCase()];
  if (month === undefined) {
    throw new Error(`Unrecognized month abbreviation: ${monthAbbr}`);
  }

  const currentYear = now.getUTCFullYear();
  const candidate = new Date(Date.UTC(currentYear, month, day));

  // Venue pages list dates without a year. A candidate date more than ~2
  // months in the past means we've wrapped into next year's listings
  // (e.g. scraping in November and seeing a January show).
  const cutoff = new Date(Date.UTC(currentYear, now.getUTCMonth() - 2, now.getUTCDate()));
  const year = candidate < cutoff ? currentYear + 1 : currentYear;

  return isoDateFromYearMonthDay(year, month, day);
}

export function isoDateFromFullMonthName(monthName: string, day: number, year: number): string {
  const month = MONTH_NAMES[monthName.toLowerCase()];
  if (month === undefined) {
    throw new Error(`Unrecognized month name: ${monthName}`);
  }
  return isoDateFromYearMonthDay(year, month, day);
}
