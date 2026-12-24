import { formatBeMonth } from '../../core/be-date.pipe';
import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { IonButton, IonIcon, IonSpinner } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { chevronBackOutline, chevronForwardOutline, createOutline } from 'ionicons/icons';
import { DataService } from '../../core/data.service';
import { Motorcycle } from '../../models/motorcycle.model';
import { Booking } from '../../models/booking.model';
import { BeDatePipe } from '../../core/be-date.pipe';
import { contactLabelKey, receiverLabelKey } from '../../core/booking-options';
import { LanguageService } from '../../core/language.service';
import { monthDays, isDateWithin, todayIso, isoToDate } from '../../core/date-utils';
import { BookingDetailModalComponent } from '../../components/booking-detail-modal/booking-detail-modal.component';
import { PageHeaderComponent } from '../../components/page-header/page-header.component';

/** ส่วนของการจอง 1 รอบ ที่ทับอยู่ในช่องวัน 1 ช่อง */
interface Seg { color: number; start: boolean; end: boolean; tip: string; time: string; b: Booking; }

const FRAME_COLORS = 4; // วนสีกรอบ 4 สี ให้การจองที่ติดกันของรถคันเดียวกันสีไม่ซ้ำกัน

@Component({
  selector: 'app-schedule',
  standalone: true,
  imports: [CommonModule, TranslateModule, BeDatePipe, IonButton, IonIcon, IonSpinner, BookingDetailModalComponent, PageHeaderComponent],
  templateUrl: './schedule.page.html',
  styleUrls: ['./schedule.page.scss']
})
export class SchedulePage implements OnInit {
  loading = true;
  motos: Motorcycle[] = [];
  bookings: Booking[] = [];

  year = new Date().getFullYear();
  month0 = new Date().getMonth();
  days: string[] = [];
  today = todayIso();

  /** segs[motoId][day] = รอบการจองที่ครอบวันนั้น (เรียงตามวันที่เริ่ม) */
  private segs = new Map<string, Map<string, Seg[]>>();

  constructor(private data: DataService, public lang: LanguageService, private router: Router) {
    addIcons({ chevronBackOutline, chevronForwardOutline, createOutline });
  }

  async ngOnInit() {
    this.motos = await this.data.getAllMotorcycles();
    this.bookings = await this.data.getAllBookings();
    this.buildDays();
    this.loading = false;
  }

  buildDays() {
    this.days = monthDays(this.year, this.month0);
    this.buildSegs();
  }

  private buildSegs() {
    this.segs.clear();
    this.motos.forEach((m) => {
      const mine = this.bookings
        .filter((b) => b.motorcycleId === m.id)
        .sort((a, b) => (a.startDate + (a.startTime || '')).localeCompare(b.startDate + (b.startTime || '')));
      const perDay = new Map<string, Seg[]>();
      mine.forEach((b, i) => {
        const tip = `${b.customerName || ''} ${b.startDate} ${b.startTime || ''} → ${b.endDate} ${b.endTime || ''}`.trim();
        this.days.forEach((d) => {
          if (!isDateWithin(d, b.startDate, b.endDate)) return;
          const list = perDay.get(d) || [];
          const start = d === b.startDate, end = d === b.endDate;
          // แสดงเวลาเล็กๆ ในช่องวันส่ง/วันคืน (ถ้าเป็นวันเดียวกันทั้งส่งและคืน ดูในหน้ารายละเอียด)
          const time = start && !end ? (b.startTime || '') : end && !start ? (b.endTime || '') : '';
          list.push({ color: i % FRAME_COLORS, start, end, tip, time, b });
          perDay.set(d, list);
        });
      });
      this.segs.set(m.id!, perDay);
    });
  }

  // ---------- รายละเอียดการจอง (กดช่องที่มีการจอง) ----------
  readonly contactLabelKey = contactLabelKey;
  readonly receiverLabelKey = receiverLabelKey;
  detailOpen = false;
  detailMoto: Motorcycle | null = null;
  detailDay = '';
  detailBookings: Booking[] = [];

  openDetail(m: Motorcycle, day: string) {
    const list = this.segsOf(m.id!, day).map((s) => s.b);
    if (list.length === 0) return;
    this.detailMoto = m;
    this.detailDay = day;
    this.detailBookings = list;
    this.detailOpen = true;
  }

  /** ปุ่มแก้ไขใน modal -> ไปหน้าประวัติการจอง และเปิดหน้าแก้ไขของการจองนั้นเลย */
  editBooking(b: Booking) {
    // popup ปิดสนิทแล้ว (component รอ dismiss ให้) จึงเปลี่ยนหน้าได้เลย
    this.router.navigate(['/bookings'], { queryParams: { edit: b.id } });
  }

  segsOf(motoId: string, day: string): Seg[] {
    return this.segs.get(motoId)?.get(day) || [];
  }

  /** วันในสัปดาห์ (อา./จ. หรือ Sun/Mon ตามภาษา) */
  dow(day: string): string {
    const th = ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'];
    const en = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    return (this.lang.current === 'th' ? th : en)[isoToDate(day).getDay()];
  }

  isWeekend(day: string): boolean {
    const w = isoToDate(day).getDay();
    return w === 0 || w === 6;
  }

  prevMonth() {
    this.month0--;
    if (this.month0 < 0) { this.month0 = 11; this.year--; }
    this.buildDays();
  }

  nextMonth() {
    this.month0++;
    if (this.month0 > 11) { this.month0 = 0; this.year++; }
    this.buildDays();
  }

  isBusy(motoId: string, day: string): boolean {
    return this.bookings.some((b) => b.motorcycleId === motoId && isDateWithin(day, b.startDate, b.endDate));
  }

  /** สีรถ (ชื่อไทย/อังกฤษ) -> สีจุดแสดงในตาราง ถ้าไม่รู้จักชื่อสี จะไม่แสดงจุด แต่ยังแสดงชื่อสีเป็นตัวอักษร */
  swatch(color?: string): string {
    const c = (color || '').trim().toLowerCase();
    const map: { [k: string]: string } = {
      'แดง': '#ef4444', 'red': '#ef4444', 'ดำ': '#111827', 'black': '#111827', 'ขาว': '#ffffff', 'white': '#ffffff',
      'เทา': '#9ca3af', 'grey': '#9ca3af', 'gray': '#9ca3af', 'เงิน': '#cbd5e1', 'silver': '#cbd5e1',
      'น้ำเงิน': '#2563eb', 'ฟ้า': '#38bdf8', 'blue': '#2563eb', 'เขียว': '#22c55e', 'green': '#22c55e',
      'เหลือง': '#facc15', 'yellow': '#facc15', 'ส้ม': '#f97316', 'orange': '#f97316', 'ชมพู': '#ec4899', 'pink': '#ec4899',
      'ม่วง': '#8b5cf6', 'purple': '#8b5cf6', 'น้ำตาล': '#92400e', 'brown': '#92400e', 'ทอง': '#d4a017', 'gold': '#d4a017',
      'ครีม': '#fef3c7', 'cream': '#fef3c7'
    };
    const key = Object.keys(map).find((k) => c.includes(k));
    return key ? map[key] : '';
  }

  dayNum(day: string): string {
    return day.split('-')[2];
  }

  get monthLabel(): string {
    return formatBeMonth(this.year, this.month0);
  }
}
