import { BeDateInputComponent } from '../../components/be-date-input/be-date-input.component';
import { BeDatePipe, formatBe, formatBeMonth } from '../../core/be-date.pipe';
import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import {
  IonItem, IonInput, IonButton, IonIcon, IonToast, IonSpinner, IonBadge, AlertController
} from '@ionic/angular/standalone';
import { deleteField } from 'firebase/firestore';
import { addIcons } from 'ionicons';
import { saveOutline, buildOutline, checkmarkCircleOutline, bicycleOutline } from 'ionicons/icons';
import { DataService } from '../../core/data.service';
import { Motorcycle } from '../../models/motorcycle.model';
import { Booking } from '../../models/booking.model';
import { currentBookingOf, EffectiveStatus } from '../../core/motorcycle-status';
import { PageHeaderComponent } from '../../components/page-header/page-header.component';

@Component({
  selector: 'app-motorcycle-detail',
  standalone: true,
  imports: [BeDateInputComponent, BeDatePipe, 
    CommonModule, FormsModule, TranslateModule,
    IonItem, IonInput, IonButton, IonIcon, IonToast, IonSpinner, IonBadge,
    PageHeaderComponent
  ],
  templateUrl: './motorcycle-detail.page.html'
})
export class MotorcycleDetailPage implements OnInit {
  id = '';
  moto: Motorcycle | null = null;
  currentBooking: Booking | null = null; // การจองที่คร่อมวันนี้ (ถ้ามี)
  loading = true;
  saving = false;
  showToast = false;
  toastMsg = '';

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private data: DataService,
    private alertCtrl: AlertController,
    private translate: TranslateService
  ) {
    addIcons({ saveOutline, buildOutline, checkmarkCircleOutline, bicycleOutline });
  }

  async ngOnInit() {
    this.id = this.route.snapshot.paramMap.get('id') || '';
    const [moto, bookings] = await Promise.all([
      this.data.getMotorcycle(this.id),
      this.data.getAllBookings()
    ]);
    this.moto = moto;
    this.currentBooking = currentBookingOf(this.id, bookings);
    this.loading = false;
  }

  /** สถานะที่แสดง: ซ่อม > ถูกเช่าวันนี้ > ว่าง (ตรงกับหน้ารายการรถ/สถานะรถทั้งหมด) */
  get displayStatus(): EffectiveStatus {
    if (!this.moto) return 'available';
    if (this.moto.status === 'repair') return 'repair';
    return this.currentBooking ? 'rented' : 'available';
  }

  toggleRepair() {
    if (!this.moto) return;
    this.moto.status = this.moto.status === 'repair' ? 'available' : 'repair';
  }

  async save() {
    if (!this.moto) return;

    const [title, msg, confirmLbl, cancelLbl] = await Promise.all([
      this.translate.get('MOTO.CONFIRM_SAVE_TITLE').toPromise(),
      this.translate.get('MOTO.CONFIRM_SAVE_MSG').toPromise(),
      this.translate.get('COMMON.CONFIRM').toPromise(),
      this.translate.get('COMMON.CANCEL').toPromise()
    ]);

    const alert = await this.alertCtrl.create({
      header: title,
      message: msg,
      buttons: [
        { text: cancelLbl, role: 'cancel' },
        {
          text: confirmLbl,
          handler: () => this.doSave()
        }
      ]
    });
    await alert.present();
  }

  private async doSave() {
    if (!this.moto || !this.id) return;
    this.saving = true;
    try {
      // วันที่ทั้ง 4 ช่อง (พรบ, น้ำมันเครื่อง, ยาง, ผ้าเบรค) ไม่บังคับกรอก
      // ถ้าเว้นว่างจะลบ field ออกจาก Firestore (Firestore ไม่รับค่า undefined)
      const optional = (v?: string | null) => (v ? v : deleteField());
      await this.data.updateMotorcycle(this.id, {
        plate: this.moto.plate,
        color: this.moto.color,
        pricePerDay: this.moto.pricePerDay,
        status: this.moto.status,
        insuranceExpiry: optional(this.moto.insuranceExpiry),
        taxExpiry: optional(this.moto.taxExpiry),
        oilChangeDate: optional(this.moto.oilChangeDate),
        tireChangeDate: optional(this.moto.tireChangeDate),
        brakePadChangeDate: optional(this.moto.brakePadChangeDate)
      });
      this.toastMsg = 'MOTO.SAVED_OK';
      this.showToast = true;
    } finally {
      this.saving = false;
    }
  }
}
