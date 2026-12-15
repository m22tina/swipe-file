/** ISO week key such as "2026-W51", used to group a Wednesday's cards. */
export function isoWeekKey(date: Date = new Date()): string {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
}

export function monthKey(date: Date = new Date()): string {
  return date.toISOString().slice(0, 7);
}

/** Human label for a week key, e.g. "Week 51, 2026". */
export function weekLabel(key: string): string {
  const [year, w] = key.split("-W");
  return `Week ${Number(w)}, ${year}`;
}
