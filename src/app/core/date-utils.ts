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

/**
 * จองซ้อนกันหรือไม่ โดยเทียบ "วันที่ + เวลา"
 * วันเดียวกันจองต่อได้ ถ้าเวลาคืนรถของคนก่อน <= เวลารับรถของคนถัดไป (เวลาเท่ากัน = ส่งต่อพอดี ไม่ถือว่าทับ)
 * ถ้าไม่มีเวลา ใช้ต้นวัน (00:00) สำหรับเวลารับ และสิ้นวัน (23:59) สำหรับเวลาคืน
 */
export function bookingsOverlap(
  a: { startDate: string; startTime?: string; endDate: string; endTime?: string },
  b: { startDate: string; startTime?: string; endDate: string; endTime?: string }
): boolean {
  const s = (x: { startDate: string; startTime?: string }) => `${x.startDate}T${x.startTime || '00:00'}`;
  const e = (x: { endDate: string; endTime?: string }) => `${x.endDate}T${x.endTime || '23:59'}`;
  return s(a) < e(b) && s(b) < e(a);
}

/** วันเวลาคืนต้องหลังวันเวลารับ */
export function endAfterStart(startDate: string, startTime: string, endDate: string, endTime: string): boolean {
  return `${endDate}T${endTime || '23:59'}` > `${startDate}T${startTime || '00:00'}`;
}

/**
 * จำนวนวันเช่า นับตามชั่วโมงจริง (24 ชม. = 1 วัน)
 *  - ส่วนเกินจากวันเต็มไม่เกิน 2 ชม.  -> ไม่นับเพิ่ม
 *  - เกิน 2 แต่ไม่เกิน 12 ชม.          -> เพิ่มครึ่งวัน (0.5)
 *  - เกิน 12 ชม.                      -> เพิ่ม 1 วัน
 * ขั้นต่ำ 0.5 วัน (เช่าไม่เกิน 12 ชม. คิดครึ่งวัน เช่น 13:30-17:00 = 0.5 วัน) ถ้าวันเวลาไม่ถูกต้อง (คืนก่อนส่ง) คืน 0
 * เช่น 13:00 -> วันถัดไป 15:00 = 1 วัน, 13:00 -> อีก 2 วัน 19:00 = 2.5 วัน
 */
export function rentalDays(startDate: string, startTime: string, endDate: string, endTime: string): number {
  if (!startDate || !endDate) return 0;
  const at = (d: string, t: string, fallback: string) => new Date(`${d}T${t || fallback}:00`).getTime();
  const minutes = Math.round((at(endDate, endTime, '23:59') - at(startDate, startTime, '00:00')) / 60000);
  if (!(minutes > 0)) return 0;
  const full = Math.floor(minutes / 1440);
  const rem = minutes - full * 1440;
  const extra = rem > 720 ? 1 : rem > 120 ? 0.5 : 0;
  return Math.max(0.5, full + extra);
}

/** เวลาปัจจุบันรูปแบบ HH:mm (เวลาเครื่อง) */
export function nowHm(d: Date = new Date()): string {
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}
