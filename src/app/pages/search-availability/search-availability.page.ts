import { BeDateInputComponent } from '../../components/be-date-input/be-date-input.component';
import { BeDatePipe, formatBe, formatBeMonth } from '../../core/be-date.pipe';
import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { IonItem, IonInput, IonButton, IonIcon, IonBadge, IonChip } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { searchOutline, bicycleOutline } from 'ionicons/icons';
import { DataService } from '../../core/data.service';
import { Motorcycle } from '../../models/motorcycle.model';
import { Booking } from '../../models/booking.model';
import { bookingsOverlap, endAfterStart, todayIso, addDays } from '../../core/date-utils';
import { PageHeaderComponent } from '../../components/page-header/page-header.component';

interface Result extends Motorcycle {
  isAvailable: boolean;
}

@Component({
  selector: 'app-search-availability',
  standalone: true,
  imports: [BeDateInputComponent, BeDatePipe, CommonModule, FormsModule, TranslateModule, IonItem, IonInput, IonButton, IonIcon, IonBadge, IonChip, PageHeaderComponent],
  templateUrl: './search-availability.page.html',
  styleUrls: ['./search-availability.page.scss']
})
export class SearchAvailabilityPage implements OnInit {
  motos: Motorcycle[] = [];
  bookings: Booking[] = [];

  startDate = todayIso();
  startTime = '09:00';
  endDate = addDays(todayIso(), 3);
  endTime = '09:00';

  results: Result[] = [];
  activeFilter = 'all';
  searched = false;

  constructor(private data: DataService, private router: Router) {
    addIcons({ searchOutline, bicycleOutline });
  }

  async ngOnInit() {
    this.motos = await this.data.getAllMotorcycles();
    this.bookings = await this.data.getAllBookings();
  }

  /** วันเวลาคืนต้องอยู่หลังวันเวลาส่ง */
  get timesInvalid(): boolean {
    return !!this.startDate && !!this.endDate && !endAfterStart(this.startDate, this.startTime, this.endDate, this.endTime);
  }

  search() {
    if (!this.startDate || !this.endDate || this.timesInvalid) return;
    // เช็กตามวัน+เวลา: วันเดียวกันถ้าเวลาไม่ทับกันถือว่าว่าง (เช่น คืน 10:00 รับต่อ 12:00)
    const mine = { startDate: this.startDate, startTime: this.startTime, endDate: this.endDate, endTime: this.endTime };
    this.results = this.motos.map((m) => {
      const conflict = this.bookings.some((b) => b.motorcycleId === m.id && bookingsOverlap(mine, b));
      const isAvailable = m.status !== 'repair' && !conflict;
      return { ...m, isAvailable };
    });
    this.activeFilter = 'all';
    this.searched = true;
  }

  /** กดรถว่าง -> ไปหน้าจองรถ พร้อมเลือกรถและวันที่ที่ค้นหาไว้ให้ */
  book(r: Result) {
    if (!r.isAvailable) return;
    this.router.navigate(['/booking'], { queryParams: { moto: r.id, start: this.startDate, startTime: this.startTime, end: this.endDate, endTime: this.endTime } });
  }

  get availableCount() { return this.results.filter((r) => r.isAvailable).length; }
  get notAvailableCount() { return this.results.filter((r) => !r.isAvailable).length; }

  get filteredResults(): Result[] {
    if (this.activeFilter === 'all') return this.results;
    if (this.activeFilter === 'available') return this.results.filter((r) => r.isAvailable);
    return this.results.filter((r) => !r.isAvailable);
  }
}
