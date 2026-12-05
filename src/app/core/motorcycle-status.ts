import { Motorcycle } from '../models/motorcycle.model';
import { Booking } from '../models/booking.model';
import { isDateWithin, todayIso } from './date-utils';

export type EffectiveStatus = 'available' | 'rented' | 'repair';

/** การจองที่คร่อมวันนี้ของรถคันนี้ (ถ้ามี) */
export function currentBookingOf(
  motoId: string | undefined,
  bookings: Booking[],
  today: string = todayIso()
): Booking | null {
  if (!motoId) return null;
  return bookings.find((b) => b.motorcycleId === motoId && isDateWithin(today, b.startDate, b.endDate)) || null;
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
