import { ContactChannel, ReceivedBy } from '../models/booking.model';

/** ผู้รับเงิน (key เก็บใน Firestore, label อยู่ใน i18n: RECEIVER.<KEY>) */
export const RECEIVERS: ReceivedBy[] = ['meow', 'shop'];

/** ช่องทางติดต่อลูกค้า (label อยู่ใน i18n: CONTACT.<KEY>) */
export const CONTACT_CHANNELS: ContactChannel[] = ['phone', 'line', 'facebook', 'whatsapp', 'other'];

/** i18n key ของชื่อผู้รับเงิน (รายการเก่าที่ไม่มีข้อมูล = ไม่ระบุ) */
export function receiverLabelKey(r?: ReceivedBy | null): string {
  return r ? 'RECEIVER.' + r.toUpperCase() : 'RECEIVER.UNKNOWN';
}

export function contactLabelKey(c?: ContactChannel | '' | null): string {
  return c ? 'CONTACT.' + c.toUpperCase() : '';
}
