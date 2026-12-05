export function todayIso(): string {
  return toIso(new Date());
}

export function toIso(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function isoToDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function addDays(iso: string, days: number): string {
  const d = isoToDate(iso);
  d.setDate(d.getDate() + days);
  return toIso(d);
}

export function daysBetween(startIso: string, endIso: string): number {
  const start = isoToDate(startIso).getTime();
  const end = isoToDate(endIso).getTime();
  const diff = Math.round((end - start) / (1000 * 60 * 60 * 24));
  return Math.max(diff, 1);
}

/** Inclusive overlap check between two date ranges (YYYY-MM-DD strings). */
export function rangesOverlap(aStart: string, aEnd: string, bStart: string, bEnd: string): boolean {
  return isoToDate(aStart) <= isoToDate(bEnd) && isoToDate(bStart) <= isoToDate(aEnd);
}

export function isDateWithin(dateIso: string, startIso: string, endIso: string): boolean {
  const d = isoToDate(dateIso).getTime();
  return d >= isoToDate(startIso).getTime() && d <= isoToDate(endIso).getTime();
}

export function monthDays(year: number, month0: number): string[] {
  const days: string[] = [];
  const last = new Date(year, month0 + 1, 0).getDate();
  for (let i = 1; i <= last; i++) {
    days.push(toIso(new Date(year, month0, i)));
  }
  return days;
}

export function formatDisplay(iso: string): string {
  if (!iso) return '';
  const d = isoToDate(iso);
  return d.toLocaleDateString('th-TH', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

export function addMonths(iso: string, months: number): string {
  const d = isoToDate(iso);
  d.setMonth(d.getMonth() + months);
  return toIso(d);
}

/** Whole days from fromIso to toIso_ (negative when toIso_ is in the past). */
export function diffDays(fromIso: string, toIso_: string): number {
  return Math.round((isoToDate(toIso_).getTime() - isoToDate(fromIso).getTime()) / 86400000);
}
