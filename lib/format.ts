// Date formatting shared by the server and the browser.
// The building is in Finland, so times are always shown in Helsinki time.
const TIME_ZONE = "Europe/Helsinki";

const dateTimeFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: TIME_ZONE,
  weekday: "short",
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

const timeFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: TIME_ZONE,
  hour: "2-digit",
  minute: "2-digit",
});

// Example: "Thu 3 Dec, 18:00"
export function formatDateTime(date: Date | string): string {
  return dateTimeFormat.format(new Date(date));
}

// Example: "18:00"
export function formatTime(date: Date | string): string {
  return timeFormat.format(new Date(date));
}

// Example: "Thu 3 Dec, 18:00–19:00"
export function formatRange(start: Date | string, end: Date | string): string {
  return `${formatDateTime(start)}–${formatTime(end)}`;
}
