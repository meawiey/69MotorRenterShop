import { BeDatePipe, formatBe, formatBeMonth } from '../../core/be-date.pipe';
import { RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';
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
import { todayIso, isDateWithin, addMonths, diffDays } from '../../core/date-utils';
import { PageHeaderComponent } from '../../components/page-header/page-header.component';

interface ScheduleItem {
  type: 'pickup' | 'return';
  time: string;
  motorcycleModel: string;
  motorcyclePlate: string;
  customerName?: string;
}

/** ระยะเวลาแจ้งเตือนก่อนหมดอายุ (เดือน) */
const EXPIRY_ALERT_MONTHS = 2;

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
  imports: [BeDatePipe, CommonModule, RouterLink, TranslateModule, IonIcon, IonBadge, IonSpinner, PageHeaderComponent],
  templateUrl: './dashboard.page.html',
  styleUrls: ['./dashboard.page.scss']
})
export class DashboardPage implements OnInit {
  loading = true;
  userEmail = '';
  today = todayIso();

  availableCount = 0;
  rentedCount = 0;
  repairCount = 0;
  scheduleToday: ScheduleItem[] = [];
  insuranceAlerts: InsuranceAlert[] = [];

  constructor(private data: DataService, private fbSvc: FirebaseService) {
    addIcons({ bicycleOutline, arrowDownCircleOutline, arrowUpCircleOutline, buildOutline, timeOutline, shieldOutline, warningOutline, speedometerOutline });
  }

  async ngOnInit() {
    this.userEmail = this.fbSvc.currentUser?.email || '';
    await this.load();
  }

  async load() {
    this.loading = true;
    const [motos, bookings] = await Promise.all([
      this.data.getAllMotorcycles(),
      this.data.getAllBookings()
    ]);

    this.repairCount = motos.filter((m) => m.status === 'repair').length;

    const busyMotoIds = new Set(
      bookings
        .filter((b) => isDateWithin(this.today, b.startDate, b.endDate))
        .map((b) => b.motorcycleId)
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
        items.push({ type: 'pickup', time: b.startTime, motorcycleModel: b.motorcycleModel, motorcyclePlate: b.motorcyclePlate, customerName: b.customerName });
      }
      if (b.endDate === this.today) {
        items.push({ type: 'return', time: b.endTime, motorcycleModel: b.motorcycleModel, motorcyclePlate: b.motorcyclePlate, customerName: b.customerName });
      }
    });
    items.sort((a, b) => a.time.localeCompare(b.time));
    this.scheduleToday = items;

    this.loading = false;
  }

  countPickups(): number {
    return this.scheduleToday.filter((i) => i.type === 'pickup').length;
  }

  countReturns(): number {
    return this.scheduleToday.filter((i) => i.type === 'return').length;
  }
}
