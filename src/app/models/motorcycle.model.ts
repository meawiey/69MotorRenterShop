export type MotorcycleStatus = 'available' | 'rented' | 'repair';

export interface Motorcycle {
  id?: string;
  model: string;          // รุ่นรถ
  plate: string;          // ทะเบียน
  color: string;          // สี
  ballRate?: number;      // อัตราส่วนของบอล (เช่น 0.125 = 12.5%) คิดจากค่าเช่าไม่รวมค่าส่ง ว่าง/0 = ไม่มีส่วนแบ่ง
  pricePerDay: number;    // ราคาต่อวัน (ค่าเริ่มต้นสำหรับการจอง)
  status: MotorcycleStatus;
  insuranceExpiry?: string;  // วันหมดอายุ พรบ (ISO date string)
  taxExpiry?: string;        // วันหมดอายุภาษีรถ (ISO date string)
  oilChangeDate?: string;    // วันที่เปลี่ยนน้ำมันเครื่อง (ISO date string)
  tireChangeDate?: string;   // วันที่เปลี่ยนยาง (ISO date string)
  brakePadChangeDate?: string; // วันที่เปลี่ยนผ้าเบรค (ISO date string)
  customDates?: { [typeId: string]: string }; // วันที่ประเภทที่ผู้ใช้เพิ่มเอง (key = id ของ DateFieldType)
  createdAt?: number;
  updatedAt?: number;
}

/** ประเภทวันที่ที่ผู้ใช้เพิ่มเอง ใช้ร่วมกันทุกคัน (คอลเลกชัน dateFieldTypes) */
export interface DateFieldType {
  id?: string;
  nameTh: string;
  nameEn?: string;
  createdAt?: number;
}
