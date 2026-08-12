import { describe, it, expect } from 'vitest';
import { inferIsoDateFromAbbrMonth, isoDateFromFullMonthName } from '../../server/scrapers/dateUtils';

describe('inferIsoDateFromAbbrMonth', () => {
  it('builds an ISO date in the current year when the month has not passed', () => {
    const now = new Date(Date.UTC(2026, 7, 11)); // Aug 11, 2026
    expect(inferIsoDateFromAbbrMonth('AUG', 28, now)).toBe('2026-08-28');
  });

  it('handles the SEPT alias for September', () => {
    const now = new Date(Date.UTC(2026, 7, 11));
    expect(inferIsoDateFromAbbrMonth('SEPT', 11, now)).toBe('2026-09-11');
  });

  it('is case-insensitive on the month abbreviation', () => {
    const now = new Date(Date.UTC(2026, 7, 11));
    expect(inferIsoDateFromAbbrMonth('oct', 30, now)).toBe('2026-10-30');
  });

  it('rolls over to next year when the month has already passed', () => {
    const now = new Date(Date.UTC(2026, 10, 1)); // Nov 1, 2026
    expect(inferIsoDateFromAbbrMonth('JAN', 15, now)).toBe('2027-01-15');
  });

  it('throws on an unrecognized month abbreviation', () => {
    const now = new Date(Date.UTC(2026, 7, 11));
    expect(() => inferIsoDateFromAbbrMonth('XYZ', 1, now)).toThrow();
  });
});

describe('isoDateFromFullMonthName', () => {
  it('builds an ISO date from a full month name, day, and year', () => {
    expect(isoDateFromFullMonthName('August', 14, 2026)).toBe('2026-08-14');
  });

  it('is case-insensitive on the month name', () => {
    expect(isoDateFromFullMonthName('september', 1, 2026)).toBe('2026-09-01');
  });

  it('throws on an unrecognized month name', () => {
    expect(() => isoDateFromFullMonthName('Smarch', 1, 2026)).toThrow();
  });
});
