export type ReceivedBy = 'meow' | 'shop';
export type ContactChannel = 'phone' | 'line' | 'facebook' | 'whatsapp' | 'other';

export interface Booking {
  id?: string;
  motorcycleId: string;
  motorcycleModel: string;
  motorcyclePlate: string;
  customerName?: string;
  contactChannel?: ContactChannel | ''; // ช่องทางติดต่อ
  contactDetail?: string;               // รายละเอียด เช่น เบอร์โทร / ชื่อไลน์
  helmets?: string | number;            // หมวกกันน็อกที่ให้ไป (ข้อความ เช่น '2' หรือ '2 ใบ + ผ้าคลุม') ข้อมูลเก่าเป็นตัวเลข
  note?: string;                        // หมายเหตุ / โน้ตอื่น ๆ ของการจองนี้
  fuelFine?: number;                    // ค่าปรับน้ำมัน (บาท) -> เป็นรายได้ของร้าน/แม่ ไม่รวมใน totalAmount
  fuelFineDate?: string;                // วันที่เพิ่มค่าปรับ (ISO) ใช้เป็นวันที่ในรายงาน
  deliveryLocation?: string;            // สถานที่ส่งรถ / นัดรับ-ส่ง
  startDate: string;   // ISO date (YYYY-MM-DD)
  startTime: string;   // HH:mm
  endDate: string;     // ISO date (YYYY-MM-DD)
  endTime: string;     // HH:mm
  pricePerDay: number; // แก้ไขได้ ค่าเริ่มต้นดึงจากรถ
  ballRate?: number;   // อัตราส่วนบอลของการจองนี้ (เช่น 0.125) ค่าเริ่มต้นดึงจากรถ แก้ได้ ไม่มี = ใช้ค่าของรถ
  totalDays: number;
  deliveryFee: number;    // ค่ารับส่ง
  deposit: number;        // ค่ามัดจำ default 500 (คืนลูกค้าภายหลัง ไม่นับเป็นรายรับ)
  discount?: number;      // ส่วนลด (บาท) กรอกแยกต่างหาก
  // ยอดสุทธิ "ไม่รวมมัดจำ" = pricePerDay * totalDays + deliveryFee - discount
  // ใช้ในหน้ายอดเงินและรายงาน (หน้าจองจะแสดงยอดรวมมัดจำให้เอง = totalAmount + deposit)
  totalAmount: number;
  paid: boolean;
  paidAt?: number;
  receivedBy?: ReceivedBy; // ใครรับเงิน (คนนี้คือคนที่ควรคืนค่ามัดจำ)
  createdAt?: number;
}
