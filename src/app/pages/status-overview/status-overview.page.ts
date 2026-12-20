import { BeDatePipe, beYear, formatBe, formatBeMonth } from '../../core/be-date.pipe';
import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { IonIcon, IonSpinner, IonBadge, IonChip, IonButton } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { bicycleOutline, chevronBackOutline, chevronForwardOutline, personOutline, callOutline, locationOutline } from 'ionicons/icons';
import { Subscription } from 'rxjs';
import { DataService } from '../../core/data.service';
import { LanguageService } from '../../core/language.service';
import { Motorcycle } from '../../models/motorcycle.model';
import { Booking } from '../../models/booking.model';
import { EffectiveStatus, currentBookingOf, effectiveStatus, isReturnPending } from '../../core/motorcycle-status';
import { contactLabelKey, receiverLabelKey } from '../../core/booking-options';
import { isDateWithin, monthDays, todayIso } from '../../core/date-utils';
import { PageHeaderComponent } from '../../components/page-header/page-header.component';

export type StatusFilter = 'all' | 'available' | 'rented' | 'pickup' | 'return' | 'repair';
const FILTERS: StatusFilter[] = ['all', 'available', 'rented', 'pickup', 'return', 'repair'];

interface Cell { iso: string; n: number; busy: boolean; today: boolean; }

interface Row {
  moto: Motorcycle;
  status: EffectiveStatus;
  booking: Booking | null; // การจองที่คร่อมวันนี้ (ไม่มี = ไม่แสดงรายละเอียด)
  pickup: boolean;         // มีรับรถวันนี้
  ret: boolean;            // มีคืนรถวันนี้
  cells: Cell[];
}

interface Group { key: string; titleKey: string; dot: string; rows: Row[]; }

@Component({
  selector: 'app-status-overview',
  standalone: true,
  imports: [BeDatePipe, CommonModule, RouterLink, TranslateModule, IonIcon, IonSpinner, IonBadge, IonChip, IonButton, PageHeaderComponent],
  templateUrl: './status-overview.page.html',
  styleUrls: ['./status-overview.page.scss']
})
export class StatusOverviewPage implements OnInit, OnDestroy {
  readonly filters = FILTERS;
  readonly contactLabelKey = contactLabelKey;
  readonly receiverLabelKey = receiverLabelKey;

  loading = true;
  today = todayIso();
  filter: StatusFilter = 'all';

  year = new Date().getFullYear();
  month0 = new Date().getMonth();

  rows: Row[] = [];
  private bookings: Booking[] = [];
  private sub?: Subscription;

  constructor(
    private data: DataService,
    private route: ActivatedRoute,
    private router: Router,
    public lang: LanguageService
  ) {
    addIcons({ bicycleOutline, chevronBackOutline, chevronForwardOutline, personOutline, callOutline, locationOutline });
  }

  async ngOnInit() {
    // filter มาจาก URL (?filter=available) เพื่อให้ dashboard ลิงก์มาได้ และกดย้อนกลับได้
    this.sub = this.route.queryParamMap.subscribe((q) => {
      const f = q.get('filter') as StatusFilter | null;
      this.filter = f && FILTERS.includes(f) ? f : 'all';
    });

    const [motos, bookings] = await Promise.all([this.data.getAllMotorcycles(), this.data.getAllBookings()]);
    this.bookings = bookings;
    this.rows = motos.map((m) => ({
      moto: m,
      status: effectiveStatus(m, bookings, this.today),
      booking: currentBookingOf(m.id, bookings, this.today),
      pickup: bookings.some((b) => b.motorcycleId === m.id && b.startDate === this.today),
      ret: bookings.some((b) => b.motorcycleId === m.id && isReturnPending(b, this.today)),
      cells: []
    }));
    this.buildCalendars();
    this.loading = false;
  }

  ngOnDestroy() {
    this.sub?.unsubscribe();
  }

  setFilter(f: StatusFilter) {
    this.router.navigate([], { queryParams: { filter: f === 'all' ? null : f }, queryParamsHandling: 'merge' });
  }

  matches(r: Row, f: StatusFilter): boolean {
    switch (f) {
      case 'available': return r.status === 'available';
      case 'rented': return r.status === 'rented';
      case 'repair': return r.status === 'repair';
      case 'pickup': return r.pickup;
      case 'return': return r.ret;
      default: return true;
    }
  }

  count(f: StatusFilter): number {
    return this.rows.filter((r) => this.matches(r, f)).length;
  }

  /** ทั้งหมด = แบ่งหมวด ว่าง/ใช้งาน/ซ่อม ส่วน filter อื่น = กลุ่มเดียว */
  get groups(): Group[] {
    if (this.filter === 'all') {
      return [
        { key: 'available', titleKey: 'STATUS_PAGE.AVAILABLE', dot: 'status-available', rows: this.rows.filter((r) => r.status === 'available') },
        { key: 'rented', titleKey: 'STATUS_PAGE.RENTED', dot: 'status-rented', rows: this.rows.filter((r) => r.status === 'rented') },
        { key: 'repair', titleKey: 'STATUS_PAGE.REPAIR_TODAY', dot: 'status-repair', rows: this.rows.filter((r) => r.status === 'repair') }
      ];
    }
    return [{
      key: this.filter,
      titleKey: 'STATUS_PAGE.FILTER_' + this.filter.toUpperCase(),
      dot: this.filter === 'repair' ? 'status-repair' : this.filter === 'available' ? 'status-available' : 'status-rented',
      rows: this.rows.filter((r) => this.matches(r, this.filter))
    }];
  }

  // ---------------- ปฏิทิน (ใช้เดือนเดียวกันทุกคัน) ----------------
  private buildCalendars() {
    const days = monthDays(this.year, this.month0);
    const lead = new Date(this.year, this.month0, 1).getDay(); // ช่องว่างก่อนวันที่ 1 (เริ่มสัปดาห์วันอาทิตย์)
    this.rows.forEach((r) => {
      const mine = this.bookings.filter((b) => b.motorcycleId === r.moto.id);
      const cells: Cell[] = [];
      for (let i = 0; i < lead; i++) cells.push({ iso: '', n: 0, busy: false, today: false });
      days.forEach((iso) => cells.push({
        iso,
        n: Number(iso.slice(8)),
        busy: mine.some((b) => isDateWithin(iso, b.startDate, b.endDate)),
        today: iso === this.today
      }));
      r.cells = cells;
    });
  }

  prevMonth() {
    this.month0--;
    if (this.month0 < 0) { this.month0 = 11; this.year--; }
    this.buildCalendars();
  }

  nextMonth() {
    this.month0++;
    if (this.month0 > 11) { this.month0 = 0; this.year++; }
    this.buildCalendars();
  }

  get monthLabel(): string {
    const m = new Date(this.year, this.month0, 1).toLocaleDateString(this.lang.current === 'th' ? 'th-TH' : 'en-US', { month: 'long' });
    return m + ' ' + beYear(this.year);
  }

  get weekdays(): string[] {
    const loc = this.lang.current === 'th' ? 'th-TH' : 'en-US';
    // 2023-01-01 เป็นวันอาทิตย์
    return Array.from({ length: 7 }, (_, i) =>
      new Date(2023, 0, 1 + i).toLocaleDateString(loc, { weekday: 'narrow' }));
  }
}
