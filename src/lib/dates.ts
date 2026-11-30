export const TIME_ZONE = "America/New_York";

/**
 * "Dec 3, 2026". Plain dates (YYYY-MM-DD, like an appointment day) are shown
 * as that calendar day; timestamps are shown in Eastern Time.
 */
export function formatDay(value: string): string {
  const plain = /^\d{4}-\d{2}-\d{2}$/.test(value);
  const d = plain ? new Date(`${value}T12:00:00Z`) : new Date(value);
  return d.toLocaleDateString("en-US", {
    timeZone: plain ? "UTC" : TIME_ZONE,
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

/** Minutes the time zone is ahead of UTC at this instant (Eastern: -300 in winter, -240 in summer). */
export function zoneOffsetMinutes(at: Date, timeZone: string = TIME_ZONE): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(at);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  const asUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second"));
  return Math.round((asUtc - at.getTime()) / 60000);
}

/** The calendar date (year, month 1-12, day, weekday 0=Sun) in the time zone. */
export function zonedDate(at: Date, timeZone: string = TIME_ZONE) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "numeric",
    day: "numeric",
    weekday: "short",
  }).formatToParts(at);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  const weekday = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
  return { year: Number(get("year")), month: Number(get("month")), day: Number(get("day")), weekday };
}

/** The UTC instant of a given hour on a calendar date in the time zone (handles daylight saving). */
export function zonedTime(year: number, month: number, day: number, hour: number, timeZone: string = TIME_ZONE): Date {
  const guess = new Date(Date.UTC(year, month - 1, day, hour));
  const first = new Date(guess.getTime() - zoneOffsetMinutes(guess, timeZone) * 60000);
  // Re-check at the resulting instant in case the offset differs there.
  return new Date(guess.getTime() - zoneOffsetMinutes(first, timeZone) * 60000);
}

/** Today's date in Eastern Time as YYYY-MM-DD. */
export function easternToday(now: Date = new Date()): string {
  const t = zonedDate(now);
  return `${t.year}-${String(t.month).padStart(2, "0")}-${String(t.day).padStart(2, "0")}`;
}
