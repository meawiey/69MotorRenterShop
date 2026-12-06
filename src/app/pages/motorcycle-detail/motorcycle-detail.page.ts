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
import { firstValueFrom } from 'rxjs';
import { addIcons } from 'ionicons';
import { saveOutline, buildOutline, checkmarkCircleOutline, bicycleOutline, addCircleOutline, trashOutline } from 'ionicons/icons';
import { DataService } from '../../core/data.service';
import { Motorcycle, DateFieldType } from '../../models/motorcycle.model';
import { Booking } from '../../models/booking.model';
import { currentBookingOf, EffectiveStatus } from '../../core/motorcycle-status';
import { LanguageService } from '../../core/language.service';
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
  dateTypes: DateFieldType[] = [];                 // ประเภทวันที่ที่เพิ่มเอง (ร่วมกันทุกคัน)
  customValues: { [typeId: string]: string } = {}; // ค่าของรถคันนี้

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private data: DataService,
    private alertCtrl: AlertController,
    private translate: TranslateService,
    public lang: LanguageService
  ) {
    addIcons({ saveOutline, buildOutline, checkmarkCircleOutline, bicycleOutline, addCircleOutline, trashOutline });
  }

  async ngOnInit() {
    this.id = this.route.snapshot.paramMap.get('id') || '';
    const [moto, bookings, types] = await Promise.all([
      this.data.getMotorcycle(this.id),
      this.data.getAllBookings(),
      this.data.getDateFieldTypes()
    ]);
    this.moto = moto;
    this.dateTypes = types;
    this.customValues = { ...(moto?.customDates || {}) };
    this.currentBooking = currentBookingOf(this.id, bookings);
    this.loading = false;
  }

  /** สถานะที่แสดง: ซ่อม > ถูกเช่าวันนี้ > ว่าง (ตรงกับหน้ารายการรถ/สถานะรถทั้งหมด) */
  get displayStatus(): EffectiveStatus {
    if (!this.moto) return 'available';
    if (this.moto.status === 'repair') return 'repair';
    return this.currentBooking ? 'rented' : 'available';
  }

  /** ชื่อประเภทวันที่ตามภาษาที่ใช้อยู่ (ถ้าไม่มีชื่อภาษานั้น ใช้อีกภาษาแทน) */
  typeLabel(t: DateFieldType): string {
    return this.lang.current === 'en' ? (t.nameEn || t.nameTh) : (t.nameTh || t.nameEn || '');
  }

  /** เพิ่มประเภทวันที่ใหม่ -> ช่องนี้จะโผล่ในรถทุกคัน */
  async addType() {
    const tr = await firstValueFrom(this.translate.get([
      'MOTO.CUSTOM_ADD_TITLE', 'MOTO.CUSTOM_ADD_MSG', 'MOTO.CUSTOM_NAME_TH', 'MOTO.CUSTOM_NAME_EN',
      'COMMON.CANCEL', 'COMMON.SAVE'
    ]));
    const alert = await this.alertCtrl.create({
      header: tr['MOTO.CUSTOM_ADD_TITLE'],
      message: tr['MOTO.CUSTOM_ADD_MSG'],
      inputs: [
        { name: 'nameTh', type: 'text', placeholder: tr['MOTO.CUSTOM_NAME_TH'] },
        { name: 'nameEn', type: 'text', placeholder: tr['MOTO.CUSTOM_NAME_EN'] }
      ],
      buttons: [
        { text: tr['COMMON.CANCEL'], role: 'cancel' },
        {
          text: tr['COMMON.SAVE'],
          handler: (v: { nameTh: string; nameEn: string }) => {
            const nameTh = (v.nameTh || '').trim();
            const nameEn = (v.nameEn || '').trim();
            if (!nameTh && !nameEn) return false; // ต้องมีชื่ออย่างน้อย 1 ภาษา
            this.createType(nameTh, nameEn);
            return true;
          }
        }
      ]
    });
    await alert.present();
  }

  private async createType(nameTh: string, nameEn: string) {
    const t = await this.data.addDateFieldType(nameTh, nameEn);
    this.dateTypes = [...this.dateTypes, t];
    this.toastMsg = 'MOTO.CUSTOM_ADDED';
    this.showToast = true;
  }

  async removeType(t: DateFieldType) {
    const tr = await firstValueFrom(this.translate.get(['MOTO.CUSTOM_DELETE_TITLE', 'MOTO.CUSTOM_DELETE_MSG', 'COMMON.CANCEL', 'COMMON.CONFIRM']));
    const alert = await this.alertCtrl.create({
      header: tr['MOTO.CUSTOM_DELETE_TITLE'],
      message: this.translate.instant('MOTO.CUSTOM_DELETE_MSG', { name: this.typeLabel(t) }),
      buttons: [
        { text: tr['COMMON.CANCEL'], role: 'cancel' },
        {
          text: tr['COMMON.CONFIRM'],
          role: 'destructive',
          handler: async () => {
            await this.data.deleteDateFieldType(t.id!);
            this.dateTypes = this.dateTypes.filter((x) => x.id !== t.id);
          }
        }
      ]
    });
    await alert.present();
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
      // วันที่ประเภทที่เพิ่มเอง: เก็บเป็น customDates.<typeId> ว่าง = ลบ field
      const customChanges: { [k: string]: any } = {};
      this.dateTypes.forEach((t) => {
        customChanges['customDates.' + t.id] = optional(this.customValues[t.id!]);
      });
      await this.data.updateMotorcycle(this.id, {
        plate: this.moto.plate,
        color: this.moto.color,
        pricePerDay: this.moto.pricePerDay,
        ballRate: Number(this.moto.ballRate) || 0,
        status: this.moto.status,
        insuranceExpiry: optional(this.moto.insuranceExpiry),
        taxExpiry: optional(this.moto.taxExpiry),
        oilChangeDate: optional(this.moto.oilChangeDate),
        tireChangeDate: optional(this.moto.tireChangeDate),
        brakePadChangeDate: optional(this.moto.brakePadChangeDate),
        ...customChanges
      });
      this.toastMsg = 'MOTO.SAVED_OK';
      this.showToast = true;
    } finally {
      this.saving = false;
    }
  }
}
