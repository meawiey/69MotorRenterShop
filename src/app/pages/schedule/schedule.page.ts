import { formatBeMonth } from '../../core/be-date.pipe';
import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';
import { IonButton, IonIcon, IonSpinner } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { chevronBackOutline, chevronForwardOutline } from 'ionicons/icons';
import { DataService } from '../../core/data.service';
import { Motorcycle } from '../../models/motorcycle.model';
import { Booking } from '../../models/booking.model';
import { monthDays, isDateWithin, todayIso } from '../../core/date-utils';
import { PageHeaderComponent } from '../../components/page-header/page-header.component';

@Component({
  selector: 'app-schedule',
  standalone: true,
  imports: [CommonModule, TranslateModule, IonButton, IonIcon, IonSpinner, PageHeaderComponent],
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

  constructor(private data: DataService) {
    addIcons({ chevronBackOutline, chevronForwardOutline });
  }

  async ngOnInit() {
    this.motos = await this.data.getAllMotorcycles();
    this.bookings = await this.data.getAllBookings();
    this.buildDays();
    this.loading = false;
  }

  buildDays() {
    this.days = monthDays(this.year, this.month0);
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

  dayNum(day: string): string {
    return day.split('-')[2];
  }

  get monthLabel(): string {
    return formatBeMonth(this.year, this.month0);
  }
}
