import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { IonIcon, IonSpinner, IonBadge } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { bicycleOutline, chevronForwardOutline } from 'ionicons/icons';
import { DataService } from '../../core/data.service';
import { Motorcycle } from '../../models/motorcycle.model';
import { effectiveStatus, EffectiveStatus } from '../../core/motorcycle-status';
import { PageHeaderComponent } from '../../components/page-header/page-header.component';

@Component({
  selector: 'app-motorcycles-list',
  standalone: true,
  imports: [CommonModule, TranslateModule, IonIcon, IonSpinner, IonBadge, PageHeaderComponent],
  templateUrl: './motorcycles-list.page.html'
})
export class MotorcyclesListPage implements OnInit {
  motos: Motorcycle[] = [];
  statusMap: Record<string, EffectiveStatus> = {};
  loading = true;

  constructor(private data: DataService, private router: Router) {
    addIcons({ bicycleOutline, chevronForwardOutline });
  }

  async ngOnInit() {
    const [motos, bookings] = await Promise.all([
      this.data.getAllMotorcycles(),
      this.data.getAllBookings()
    ]);
    this.motos = motos;
    this.statusMap = {};
    motos.forEach((m) => (this.statusMap[m.id!] = effectiveStatus(m, bookings)));
    this.loading = false;
  }

  statusOf(m: Motorcycle): EffectiveStatus {
    return this.statusMap[m.id!] || m.status;
  }

  open(m: Motorcycle) {
    this.router.navigate(['/motorcycles', m.id]);
  }
}
