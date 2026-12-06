const dateFormatter = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});

const timeFormatter = new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit' });
const dayMonthFormatter = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short' });

const monthYearFormatter = new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric' });

/** e.g. "6 Dec 2026, 2:45 pm" */
export function formatDateTime(value) {
  return dateFormatter.format(new Date(value));
}

/** The time for today, otherwise the day, e.g. "2:45 pm" or "5 Dec". */
export function formatShortDate(value, now = new Date()) {
  const date = new Date(value);
  const isToday = date.toDateString() === now.toDateString();
  return (isToday ? timeFormatter : dayMonthFormatter).format(date);
}

/** e.g. "December 2026" */
export function formatMonthYear(value) {
  return monthYearFormatter.format(new Date(value));
}

/** First word of a full name, for friendly greetings. */
export function getFirstName(name = '') {
  return name.trim().split(/\s+/)[0] ?? '';
}

/** Up to two initials, used when the user has no profile photo. */
export function getInitials(name = '') {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
}

/** Shortens text for previews without cutting mid-word where possible. */
export function preview(text, maxLength = 140) {
  const singleLine = text.replace(/\s+/g, ' ').trim();
  if (singleLine.length <= maxLength) return singleLine;
  const cut = singleLine.slice(0, maxLength);
  const lastSpace = cut.lastIndexOf(' ');
  return `${cut.slice(0, lastSpace > maxLength * 0.6 ? lastSpace : maxLength)}…`;
}
