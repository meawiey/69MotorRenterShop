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
  startDate: string;   // ISO date (YYYY-MM-DD)
  startTime: string;   // HH:mm
  endDate: string;     // ISO date (YYYY-MM-DD)
  endTime: string;     // HH:mm
  pricePerDay: number; // แก้ไขได้ ค่าเริ่มต้นดึงจากรถ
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
