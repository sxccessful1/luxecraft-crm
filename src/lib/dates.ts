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
