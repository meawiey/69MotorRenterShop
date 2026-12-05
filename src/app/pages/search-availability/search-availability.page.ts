import { BeDateInputComponent } from '../../components/be-date-input/be-date-input.component';
import { BeDatePipe, formatBe, formatBeMonth } from '../../core/be-date.pipe';
import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslateModule } from '@ngx-translate/core';
import { IonItem, IonInput, IonButton, IonIcon, IonBadge, IonChip } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { searchOutline, bicycleOutline } from 'ionicons/icons';
import { DataService } from '../../core/data.service';
import { Motorcycle } from '../../models/motorcycle.model';
import { Booking } from '../../models/booking.model';
import { rangesOverlap, todayIso, addDays } from '../../core/date-utils';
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
  endDate = addDays(todayIso(), 3);

  results: Result[] = [];
  activeFilter = 'all';
  searched = false;

  constructor(private data: DataService) {
    addIcons({ searchOutline, bicycleOutline });
  }

  async ngOnInit() {
    this.motos = await this.data.getAllMotorcycles();
    this.bookings = await this.data.getAllBookings();
  }

  search() {
    this.results = this.motos.map((m) => {
      const conflict = this.bookings.some(
        (b) => b.motorcycleId === m.id && rangesOverlap(this.startDate, this.endDate, b.startDate, b.endDate)
      );
      const isAvailable = m.status !== 'repair' && !conflict;
      return { ...m, isAvailable };
    });
    this.activeFilter = 'all';
    this.searched = true;
  }

  get availableCount() { return this.results.filter((r) => r.isAvailable).length; }
  get notAvailableCount() { return this.results.filter((r) => !r.isAvailable).length; }

  get filteredResults(): Result[] {
    if (this.activeFilter === 'all') return this.results;
    if (this.activeFilter === 'available') return this.results.filter((r) => r.isAvailable);
    return this.results.filter((r) => !r.isAvailable);
  }
}
