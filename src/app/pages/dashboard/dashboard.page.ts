import { BeDatePipe, formatBe, formatBeMonth } from '../../core/be-date.pipe';
import { Router, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { IonIcon, IonBadge, IonSpinner } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  bicycleOutline, arrowDownCircleOutline, arrowUpCircleOutline, buildOutline,
  timeOutline, shieldOutline, warningOutline, speedometerOutline
} from 'ionicons/icons';
import { DataService } from '../../core/data.service';
import { FirebaseService } from '../../core/firebase.service';
import { Motorcycle } from '../../models/motorcycle.model';
import { Booking } from '../../models/booking.model';
import { todayIso, addMonths, diffDays, nowHm } from '../../core/date-utils';
import { currentBookingOf, hasEnded } from '../../core/motorcycle-status';
import { BookingDetailModalComponent } from '../../components/booking-detail-modal/booking-detail-modal.component';
import { PageHeaderComponent } from '../../components/page-header/page-header.component';

interface ScheduleItem {
  type: 'pickup' | 'return';
  time: string;
  /** รายการคืนรถที่เลยเวลาแล้ว (แสดงจาง ๆ ไม่นับในตัวเลข) */
  done?: boolean;
  motorcycleModel: string;
  motorcyclePlate: string;
  customerName?: string;
  booking: Booking;
}

/** ระยะเวลาแจ้งเตือนก่อนหมดอายุ (เดือน) */
const EXPIRY_ALERT_MONTHS = 3;

interface InsuranceAlert {
  kind: 'insurance' | 'tax';
  model: string;
  plate: string;
  expiry: string;
  daysLeft: number; // ติดลบ = หมดอายุแล้ว
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [BeDatePipe, CommonModule, RouterLink, TranslateModule, IonIcon, IonBadge, IonSpinner, BookingDetailModalComponent, PageHeaderComponent],
  templateUrl: './dashboard.page.html',
  styleUrls: ['./dashboard.page.scss']
})
export class DashboardPage implements OnInit, OnDestroy {
  loading = true;
  userEmail = '';
  today = todayIso();

  availableCount = 0;
  rentedCount = 0;
  repairCount = 0;
  scheduleToday: ScheduleItem[] = [];
  insuranceAlerts: InsuranceAlert[] = [];
  private motos: Motorcycle[] = [];
  private bookings: Booking[] = [];
  private timer?: ReturnType<typeof setInterval>;

  constructor(private data: DataService, private fbSvc: FirebaseService, private router: Router, private translate: TranslateService) {
    addIcons({ bicycleOutline, arrowDownCircleOutline, arrowUpCircleOutline, buildOutline, timeOutline, shieldOutline, warningOutline, speedometerOutline });
  }

  async ngOnInit() {
    this.userEmail = this.fbSvc.currentUser?.email || '';
    await this.load();
    // เวลาเดินต่อเนื่อง: คำนวณใหม่ทุกนาที (ไม่ต้องโหลดข้อมูลใหม่) เพื่อให้ตัวเลขเปลี่ยนเมื่อถึงเวลาคืนรถ
    this.timer = setInterval(() => this.compute(), 60_000);
  }

  ngOnDestroy() {
    if (this.timer) clearInterval(this.timer);
  }

  async load() {
    this.loading = true;
    const [motos, bookings] = await Promise.all([
      this.data.getAllMotorcycles(),
      this.data.getAllBookings()
    ]);

    this.motos = motos;
    this.bookings = bookings;
    this.compute();
    this.loading = false;
  }

  /** คำนวณตัวเลขทั้งหมดจากข้อมูลที่โหลดไว้ + เวลาปัจจุบัน */
  private compute() {
    const motos = this.motos;
    const bookings = this.bookings;
    this.today = todayIso();
    const nowTime = nowHm();

    this.repairCount = motos.filter((m) => m.status === 'repair').length;

    // รถที่ยังไม่ว่าง = มีการจองคร่อมวันนี้ที่ยังไม่ถึงเวลาคืน (ฝั่งวันเริ่มคิดระดับวันเหมือนเดิม)
    const busyMotoIds = new Set(
      motos.filter((m) => currentBookingOf(m.id, bookings, this.today, nowTime)).map((m) => m.id!)
    );

    this.rentedCount = motos.filter((m) => m.status !== 'repair' && busyMotoIds.has(m.id!)).length;
    this.availableCount = motos.filter((m) => m.status !== 'repair' && !busyMotoIds.has(m.id!)).length;

    // เตือน พรบ. และภาษีรถ: หมดอายุแล้ว หรือจะหมดภายใน 2 เดือนนับจากวันนี้
    const limit = addMonths(this.today, EXPIRY_ALERT_MONTHS);
    const alerts: InsuranceAlert[] = [];
    motos.forEach((m) => {
      (['insurance', 'tax'] as const).forEach((kind) => {
        const expiry = kind === 'insurance' ? m.insuranceExpiry : m.taxExpiry;
        if (expiry && expiry <= limit) {
          alerts.push({ kind, model: m.model, plate: m.plate, expiry, daysLeft: diffDays(this.today, expiry) });
        }
      });
    });
    this.insuranceAlerts = alerts.sort((a, b) => a.expiry.localeCompare(b.expiry));

    const items: ScheduleItem[] = [];
    bookings.forEach((b: Booking) => {
      if (b.startDate === this.today) {
        items.push({ type: 'pickup', time: b.startTime, motorcycleModel: b.motorcycleModel, motorcyclePlate: b.motorcyclePlate, customerName: b.customerName, booking: b });
      }
      if (b.endDate === this.today) {
        items.push({ type: 'return', done: hasEnded(b, this.today, nowTime), time: b.endTime, motorcycleModel: b.motorcycleModel, motorcyclePlate: b.motorcyclePlate, customerName: b.customerName, booking: b });
      }
    });
    items.sort((a, b) => a.time.localeCompare(b.time));
    this.scheduleToday = items;
  }

  // ---------- popup รายละเอียด (กดการ์ดส่งรถ/คืนรถ หรือกดแถวในตารางวันนี้) ----------
  detailOpen = false;
  detailTitle = '';
  detailSub = '';
  detailBookings: Booking[] = [];

  private showDetail(titleKey: string, list: Booking[]) {
    this.detailTitle = this.translate.instant(titleKey);
    this.detailSub = formatBe(this.today);
    this.detailBookings = list;
    this.detailOpen = true;
  }

  /** กดการ์ด "ส่งรถ" / "คืนรถ": รายการที่ตรงกับตัวเลขบนการ์ด */
  openList(type: 'pickup' | 'return') {
    const list = this.scheduleToday.filter((i) => i.type === type && !i.done).map((i) => i.booking);
    if (list.length === 0) return;
    this.showDetail(type === 'pickup' ? 'DASHBOARD.PICKUPS_TODAY' : 'DASHBOARD.RETURNS_TODAY', list);
  }

  openItem(item: ScheduleItem) {
    this.showDetail(item.type === 'pickup' ? 'DASHBOARD.PICKUP' : 'DASHBOARD.RETURN', [item.booking]);
  }

  /** ปุ่มแก้ไขใน popup -> ไปหน้าประวัติการจองและเปิดหน้าแก้ไข (popup ปิดสนิทก่อนแล้ว) */
  editBooking(b: Booking) {
    this.router.navigate(['/bookings'], { queryParams: { edit: b.id } });
  }

  countPickups(): number {
    return this.scheduleToday.filter((i) => i.type === 'pickup').length;
  }

  countReturns(): number {
    return this.scheduleToday.filter((i) => i.type === 'return' && !i.done).length;
  }
}
