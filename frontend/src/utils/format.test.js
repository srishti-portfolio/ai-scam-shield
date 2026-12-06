import { describe, expect, it } from 'vitest';
import {
  formatDateTime,
  formatMonthYear,
  formatShortDate,
  getFirstName,
  getInitials,
  preview,
} from './format.js';

describe('date formatting', () => {
  const value = '2026-12-06T09:15:00.000Z';

  it('shows only the time for something that happened today', () => {
    const now = new Date(2026, 11, 6, 18, 0);
    expect(formatShortDate(new Date(2026, 11, 6, 14, 45), now)).toMatch(/^2:45\s?pm$/i);
  });

  it('shows the day and month for an earlier day', () => {
    const now = new Date(2026, 11, 6, 18, 0);
    expect(formatShortDate(new Date(2026, 11, 5, 14, 45), now)).toBe('5 Dec');
  });

  it('compares against the current time by default', () => {
    expect(formatShortDate(new Date())).toMatch(/\d:\d\d/);
  });

  it('formats a date and time with the month name and year', () => {
    expect(formatDateTime(value)).toMatch(/Dec 2026/);
  });

  it('formats a month and year', () => {
    expect(formatMonthYear(value)).toBe('December 2026');
  });
});

describe('getFirstName', () => {
  it('returns the first word of a name', () => {
    expect(getFirstName('  Asha  Rao ')).toBe('Asha');
  });

  it('copes with a missing name', () => {
    expect(getFirstName()).toBe('');
  });
});

describe('getInitials', () => {
  it('uses up to two initials in upper case', () => {
    expect(getInitials('asha devi rao')).toBe('AD');
    expect(getInitials('Meera')).toBe('M');
  });

  it('returns an empty string for an empty name', () => {
    expect(getInitials('   ')).toBe('');
    expect(getInitials()).toBe('');
  });
});

describe('preview', () => {
  it('collapses whitespace and keeps short text as it is', () => {
    expect(preview('Hello\n\n  there')).toBe('Hello there');
  });

  it('cuts long text at a word boundary', () => {
    expect(preview('one two three four five six', 15)).toBe('one two three…');
  });

  it('cuts mid-word when there is no sensible word boundary', () => {
    expect(preview('a abcdefghijklmnopqrstuvwxyz', 10)).toBe('a abcdefgh…');
  });
});
