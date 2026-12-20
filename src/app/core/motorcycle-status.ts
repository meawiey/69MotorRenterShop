import { Motorcycle } from '../models/motorcycle.model';
import { Booking } from '../models/booking.model';
import { isDateWithin, nowHm, todayIso } from './date-utils';

export type EffectiveStatus = 'available' | 'rented' | 'repair';

/**
 * การจองนี้คืนรถไปแล้วหรือยัง (นับเฉพาะวันนี้จริง: วันสิ้นสุดเป็นวันนี้ และเลยเวลาคืนแล้ว)
 * ถ้าไม่ได้ระบุเวลาคืน ถือว่ายังไม่คืนจนจบวัน
 */
export function hasEnded(b: Booking, today: string = todayIso(), nowTime: string = nowHm()): boolean {
  return b.endDate === today && today === todayIso() && !!b.endTime && b.endTime <= nowTime;
}

/** วันนี้ต้องคืนรถ และยังไม่ถึงเวลาคืน (ใช้นับ "คืนรถ" บน dashboard) */
export function isReturnPending(b: Booking, today: string = todayIso(), nowTime: string = nowHm()): boolean {
  return b.endDate === today && !hasEnded(b, today, nowTime);
}

/**
 * การจองที่คร่อมวันนี้ของรถคันนี้ (ถ้ามี)
 * ฝั่งวันเริ่มคิดระดับวันเหมือนเดิม แต่ถ้าถึงเวลาคืนของวันสิ้นสุดแล้ว ถือว่าจบการเช่า
 */
export function currentBookingOf(
  motoId: string | undefined,
  bookings: Booking[],
  today: string = todayIso(),
  nowTime: string = nowHm()
): Booking | null {
  if (!motoId) return null;
  return (
    bookings.find(
      (b) => b.motorcycleId === motoId && isDateWithin(today, b.startDate, b.endDate) && !hasEnded(b, today, nowTime)
    ) || null
  );
}

/**
 * สถานะจริงของวันนี้: ซ่อม > ถูกเช่า (มีการจองคร่อมวันนี้) > ว่าง
 * ค่า status ใน Firestore เก็บแค่ available/repair การจองไม่ได้เปลี่ยนค่านี้ จึงต้องคำนวณจากการจอง
 */
export function effectiveStatus(
  m: Motorcycle,
  bookings: Booking[],
  today: string = todayIso()
): EffectiveStatus {
  if (m.status === 'repair') return 'repair';
  return currentBookingOf(m.id, bookings, today) ? 'rented' : 'available';
}
