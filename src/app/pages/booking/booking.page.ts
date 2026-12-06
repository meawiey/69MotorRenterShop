import { BeDateInputComponent } from '../../components/be-date-input/be-date-input.component';
import { BeDatePipe, formatBe, formatBeMonth } from '../../core/be-date.pipe';
import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslateModule } from '@ngx-translate/core';
import {
  IonItem, IonInput, IonSelect, IonSelectOption, IonButton, IonIcon, IonToast, IonText
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { calendarOutline, chevronBackOutline, chevronForwardOutline, saveOutline } from 'ionicons/icons';
import { DataService } from '../../core/data.service';
import { Motorcycle } from '../../models/motorcycle.model';
import { Booking, ContactChannel } from '../../models/booking.model';
import { CONTACT_CHANNELS } from '../../core/booking-options';
import { monthDays, toIso, rentalDays, bookingsOverlap, endAfterStart, todayIso } from '../../core/date-utils';
import { PageHeaderComponent } from '../../components/page-header/page-header.component';

@Component({
  selector: 'app-booking',
  standalone: true,
  imports: [BeDateInputComponent, BeDatePipe, 
    CommonModule, FormsModule, TranslateModule,
    IonItem, IonInput, IonSelect, IonSelectOption, IonButton, IonIcon, IonToast, IonText,
    PageHeaderComponent
  ],
  templateUrl: './booking.page.html',
  styleUrls: ['./booking.page.scss']
})
export class BookingPage implements OnInit {
  motos: Motorcycle[] = [];
  bookings: Booking[] = [];

  selectedMotoId = '';
  customerName = '';
  contactChannel: ContactChannel | '' = '';
  contactDetail = '';
  readonly channels = CONTACT_CHANNELS;
  startDate = todayIso();
  startTime = '09:00';
  endDate = todayIso();
  endTime = '09:00';
  pricePerDay: number | null = null;
  deliveryFee = 0;
  discount = 0;
  deposit = 500;

  calYear = new Date().getFullYear();
  calMonth0 = new Date().getMonth();
  calDays: string[] = [];

  saving = false;
  showToast = false;
  toastMsg = '';

  constructor(private data: DataService) {
    addIcons({ calendarOutline, chevronBackOutline, chevronForwardOutline, saveOutline });
  }

  async ngOnInit() {
    this.motos = await this.data.getAllMotorcycles();
    this.bookings = await this.data.getAllBookings();
    this.buildCalendar();
    // ไม่เลือกรถให้ก่อน: ให้ผู้ใช้เลือกเอง ฟอร์มที่เหลือจะแสดงหลังเลือกรถ
  }

  /** คืนค่าทุกช่องเป็นเหมือนตอนเปิดหน้าครั้งแรก */
  private resetForm() {
    this.selectedMotoId = '';
    this.customerName = '';
    this.contactChannel = '';
    this.contactDetail = '';
    this.startDate = todayIso();
    this.startTime = '09:00';
    this.endDate = todayIso();
    this.endTime = '09:00';
    this.pricePerDay = null;
    this.deliveryFee = 0;
    this.discount = 0;
    this.deposit = 500;
    this.calYear = new Date().getFullYear();
    this.calMonth0 = new Date().getMonth();
    this.buildCalendar();
  }

  buildCalendar() {
    this.calDays = monthDays(this.calYear, this.calMonth0);
  }

  prevMonth() {
    this.calMonth0--;
    if (this.calMonth0 < 0) { this.calMonth0 = 11; this.calYear--; }
    this.buildCalendar();
  }

  nextMonth() {
    this.calMonth0++;
    if (this.calMonth0 > 11) { this.calMonth0 = 0; this.calYear++; }
    this.buildCalendar();
  }

  onMotoChange() {
    const m = this.motos.find((x) => x.id === this.selectedMotoId);
    if (m) this.pricePerDay = m.pricePerDay;
  }

  busyBookingsForSelected(): Booking[] {
    return this.bookings.filter((b) => b.motorcycleId === this.selectedMotoId);
  }

  isDayBusy(day: string): boolean {
    return this.busyBookingsForSelected().some((b) => day >= b.startDate && day <= b.endDate);
  }

  get totalDays(): number {
    if (!this.startDate || !this.endDate) return 0;
    return rentalDays(this.startDate, this.startTime, this.endDate, this.endTime);
  }

  /** ค่าเช่า = ราคาต่อวัน x จำนวนวัน */
  get rentalFee(): number {
    return Math.round((this.pricePerDay || 0) * this.totalDays); // ปัดเป็นบาทเต็ม (กรณีครึ่งวัน)
  }

  /** ยอดสุทธิ "ไม่รวมมัดจำ" (ค่าเช่า + ค่ารับส่ง - ส่วนลด) ค่านี้คือค่าที่เก็บลง Firestore ไปแสดงที่หน้ายอดเงิน/รายงาน */
  get totalAmount(): number {
    return Math.max(0, this.rentalFee + (this.deliveryFee || 0) - (this.discount || 0));
  }

  /** ยอดรวมที่แสดงในหน้านี้: รวมค่ามัดจำด้วย */
  get totalWithDeposit(): number {
    return this.totalAmount + (this.deposit || 0);
  }

  get hasConflict(): boolean {
    if (!this.selectedMotoId || !this.startDate || !this.endDate) return false;
    if (this.timesInvalid) return false;
    const mine = { startDate: this.startDate, startTime: this.startTime, endDate: this.endDate, endTime: this.endTime };
    return this.busyBookingsForSelected().some((b) => bookingsOverlap(mine, b));
  }

  /** วันเวลาคืนไม่หลังวันเวลารับ */
  get timesInvalid(): boolean {
    if (!this.startDate || !this.endDate) return false;
    return !endAfterStart(this.startDate, this.startTime, this.endDate, this.endTime);
  }

  get valid(): boolean {
    return !!this.selectedMotoId && !!this.startDate && !!this.endDate &&
      this.pricePerDay !== null && !this.timesInvalid && !this.hasConflict;
  }

  async save() {
    if (!this.valid) return;
    const moto = this.motos.find((m) => m.id === this.selectedMotoId);
    if (!moto) return;

    this.saving = true;
    try {
      await this.data.addBooking({
        motorcycleId: moto.id!,
        motorcycleModel: moto.model,
        motorcyclePlate: moto.plate,
        customerName: this.customerName.trim(),
        contactChannel: this.contactChannel,
        contactDetail: this.contactDetail.trim(),
        startDate: this.startDate,
        startTime: this.startTime,
        endDate: this.endDate,
        endTime: this.endTime,
        pricePerDay: this.pricePerDay || 0,
        totalDays: this.totalDays,
        deliveryFee: this.deliveryFee || 0,
        discount: this.discount || 0,
        deposit: this.deposit || 0,
        totalAmount: this.totalAmount,
        paid: false
      } as Booking);

      this.toastMsg = 'BOOKING.SAVED_OK';
      this.showToast = true;
      this.bookings = await this.data.getAllBookings();
      this.resetForm();
    } finally {
      this.saving = false;
    }
  }

  get calMonthLabel(): string {
    return formatBeMonth(this.calYear, this.calMonth0);
  }
}
