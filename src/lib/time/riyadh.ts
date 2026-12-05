/** All timestamps are stored in UTC (timestamptz). Display is always Asia/Riyadh. */
export const APP_TIMEZONE = "Asia/Riyadh";
export const APP_LOCALE = "ar-SA-u-ca-gregory-nu-latn";

/** Hour of day (0–23) in Riyadh for the given instant. */
export function riyadhHour(at: Date): number {
  const h = new Intl.DateTimeFormat("en-GB", {
    timeZone: APP_TIMEZONE,
    hour: "2-digit",
    hourCycle: "h23",
  }).format(at);
  return Number(h);
}

/** Greeting for the owner dashboard, based on Riyadh time. */
export function greeting(at: Date): "صباح الخير" | "مساء الخير" {
  const h = riyadhHour(at);
  return h >= 4 && h < 12 ? "صباح الخير" : "مساء الخير";
}

export function formatDate(at: Date, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "long" }): string {
  return new Intl.DateTimeFormat(APP_LOCALE, { timeZone: APP_TIMEZONE, ...opts }).format(at);
}

export function formatTime(at: Date): string {
  return new Intl.DateTimeFormat(APP_LOCALE, {
    timeZone: APP_TIMEZONE,
    hour: "numeric",
    minute: "2-digit",
  }).format(at);
}

/** Short Arabic relative time to a deadline, e.g. "خلال 5 س" / "متأخرة 20 س". */
export function relativeDue(due: Date, now: Date): { text: string; late: boolean } {
  const diffMin = Math.round((due.getTime() - now.getTime()) / 60000);
  const late = diffMin < 0;
  const m = Math.abs(diffMin);
  const value = m < 60 ? `${m} د` : m < 48 * 60 ? `${Math.round(m / 60)} س` : `${Math.round(m / 1440)} يوم`;
  return { text: late ? `متأخرة ${value}` : `خلال ${value}`, late };
}
