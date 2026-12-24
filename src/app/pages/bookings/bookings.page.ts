import { BeDateInputComponent } from '../../components/be-date-input/be-date-input.component';
import { BeDatePipe, formatBe, formatBeMonth } from '../../core/be-date.pipe';
import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import {
  IonButton, IonIcon, IonBadge, IonSpinner, IonToast, IonChip, IonModal, IonHeader, IonToolbar,
  IonTitle, IonButtons, IonContent, IonFooter, IonItem, IonInput, IonTextarea, IonSelect, IonSelectOption, IonText,
  AlertController
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { receiptOutline, trashOutline, createOutline, closeOutline, arrowForwardOutline, chevronBackOutline, chevronForwardOutline } from 'ionicons/icons';
import { firstValueFrom } from 'rxjs';
import { DataService } from '../../core/data.service';
import { Booking, ContactChannel, ReceivedBy } from '../../models/booking.model';
import { CONTACT_CHANNELS, RECEIVERS, contactLabelKey, receiverLabelKey } from '../../core/booking-options';
import { rentalDays, bookingsOverlap, endAfterStart, todayIso } from '../../core/date-utils';
import { PageHeaderComponent } from '../../components/page-header/page-header.component';

type Filter = 'all' | 'unpaid' | 'paid';
type Kind = 'text' | 'rate' | 'count' | 'money' | 'channel' | 'receiver' | 'date' | 'time';

interface FormState {
  customerName: string;
  contactChannel: ContactChannel | '';
  contactDetail: string;
  deliveryLocation: string;
  helmets: string;
  note: string;
  fuelFine: number | string;
  fuelFineDate: string;
  startDate: string;
  startTime: string;
  endDate: string;
  endTime: string;
  pricePerDay: number | string;
  ballRate: number | string;
  deliveryFee: number | string;
  discount: number | string;
  deposit: number | string;
  receivedBy: ReceivedBy | '';
}

interface Change {
  label: string;
  before: string;
  after: string;
}

/** ฟิลด์ที่แก้ได้ และ label (i18n) ที่ใช้ตอนสรุปการเปลี่ยนแปลง */
const FIELDS: { key: keyof FormState; label: string; kind: Kind }[] = [
  { key: 'customerName', label: 'BOOKING.CUSTOMER_NAME', kind: 'text' },
  { key: 'contactChannel', label: 'CONTACT.CHANNEL', kind: 'channel' },
  { key: 'contactDetail', label: 'CONTACT.DETAIL', kind: 'text' },
  { key: 'deliveryLocation', label: 'BOOKING.LOCATION', kind: 'text' },
  { key: 'helmets', label: 'BOOKING.HELMETS', kind: 'text' },
  { key: 'note', label: 'BOOKING.NOTE', kind: 'text' },
  { key: 'startDate', label: 'BOOKING.START_DATE', kind: 'date' },
  { key: 'startTime', label: 'BOOKING.START_TIME', kind: 'time' },
  { key: 'endDate', label: 'BOOKING.END_DATE', kind: 'date' },
  { key: 'endTime', label: 'BOOKING.END_TIME', kind: 'time' },
  { key: 'pricePerDay', label: 'BOOKING.PRICE_PER_DAY', kind: 'money' },
  { key: 'ballRate', label: 'MOTO.BALL_RATE', kind: 'rate' },
  { key: 'deliveryFee', label: 'BOOKING.DELIVERY_FEE', kind: 'money' },
  { key: 'discount', label: 'BOOKING.DISCOUNT', kind: 'money' },
  { key: 'deposit', label: 'BOOKING.DEPOSIT', kind: 'money' },
  { key: 'fuelFine', label: 'BOOKING.FUEL_FINE', kind: 'money' },
  { key: 'fuelFineDate', label: 'BOOKING.FUEL_FINE_DATE', kind: 'date' },
  { key: 'receivedBy', label: 'RECEIVER.RECEIVED_BY', kind: 'receiver' }
];

const num = (v: number | string | null | undefined) => Math.max(0, Number(v) || 0);

@Component({
  selector: 'app-bookings',
  standalone: true,
  imports: [BeDateInputComponent, BeDatePipe, 
    CommonModule, FormsModule, TranslateModule,
    IonButton, IonIcon, IonBadge, IonSpinner, IonToast, IonChip, IonModal, IonHeader, IonToolbar,
    IonTitle, IonButtons, IonContent, IonFooter, IonItem, IonInput, IonTextarea, IonSelect, IonSelectOption, IonText,
    PageHeaderComponent
  ],
  templateUrl: './bookings.page.html',
  styleUrls: ['./bookings.page.scss']
})
export class BookingsPage implements OnInit {
  items: Booking[] = [];
  loading = true;
  filter: Filter = 'all';
  toastKey = '';
  showToast = false;

  readonly channels = CONTACT_CHANNELS;
  readonly receivers = RECEIVERS;
  readonly contactLabelKey = contactLabelKey;
  readonly receiverLabelKey = receiverLabelKey;

  // ---- edit modal state ----
  editing: Booking | null = null;
  form!: FormState;
  step: 'form' | 'review' = 'form';
  changes: Change[] = [];
  /** อัตราบอลปัจจุบันของแต่ละคัน ใช้เป็นค่าเริ่มต้นของการจองเก่าที่ยังไม่เคยเก็บอัตรา */
  private motoRates = new Map<string, number>();
  saving = false;

  constructor(
    private data: DataService,
    private alertCtrl: AlertController,
    private translate: TranslateService,
    private route: ActivatedRoute,
    private router: Router
  ) {
    addIcons({ receiptOutline, trashOutline, createOutline, closeOutline, arrowForwardOutline, chevronBackOutline, chevronForwardOutline });
  }

  async ngOnInit() {
    await this.load();
    // มาจากหน้าตารางเวลา: /bookings?edit=<id> -> เปิดหน้าแก้ไขของการจองนั้นเลย
    const editId = this.route.snapshot.queryParamMap.get('edit');
    if (editId) {
      const target = this.items.find((x) => x.id === editId);
      // รอให้หน้าวาดเสร็จก่อน ไม่งั้น modal ที่ตั้ง isOpen ตั้งแต่ต้นจะไม่เปิด
      if (target) setTimeout(() => this.openEdit(target), 150);
      this.router.navigate([], { queryParams: { edit: null }, queryParamsHandling: 'merge', replaceUrl: true });
    }
  }

  async load() {
    this.loading = true;
    try {
      const [all, motos] = await Promise.all([this.data.getAllBookings(), this.data.getAllMotorcycles()]);
      this.motoRates = new Map(motos.map((m) => [m.id!, Number(m.ballRate) || 0]));
      this.items = all.sort((a, b) =>
        (b.startDate + b.startTime).localeCompare(a.startDate + a.startTime)
      );
    } finally {
      this.loading = false;
    }
  }

  // ---------- แบ่งหน้า (20 รายการ/หน้า เรียงจากล่าสุด) ----------
  readonly pageSize = 20;
  page = 1;

  setFilter(f: Filter) {
    this.filter = f;
    this.page = 1;
  }

  get totalPages(): number {
    return Math.max(1, Math.ceil(this.filtered.length / this.pageSize));
  }

  /** รายการของหน้าปัจจุบัน */
  get paged(): Booking[] {
    if (this.page > this.totalPages) this.page = this.totalPages; // เผื่อลบจนหน้าสุดท้ายว่าง
    const start = (this.page - 1) * this.pageSize;
    return this.filtered.slice(start, start + this.pageSize);
  }

  goPage(p: number) {
    this.page = Math.min(Math.max(1, p), this.totalPages);
    (document.querySelector('ion-content') as any)?.scrollToTop?.(200);
    window.scrollTo({ top: 0 });
  }

  get filtered(): Booking[] {
    if (this.filter === 'paid') return this.items.filter((b) => b.paid);
    if (this.filter === 'unpaid') return this.items.filter((b) => !b.paid);
    return this.items;
  }

  count(f: Filter): number {
    if (f === 'paid') return this.items.filter((b) => b.paid).length;
    if (f === 'unpaid') return this.items.filter((b) => !b.paid).length;
    return this.items.length;
  }

  private toast(key: string) {
    this.toastKey = key;
    this.showToast = true;
  }

  // =====================================================================
  // ลบ
  // =====================================================================
  async remove(b: Booking) {
    const t = await firstValueFrom(this.translate.get([
      'BOOKINGS.CONFIRM_TITLE',
      b.paid ? 'BOOKINGS.CONFIRM_PAID_MSG' : 'BOOKINGS.CONFIRM_MSG',
      'BOOKINGS.DELETE',
      'COMMON.CANCEL'
    ]));

    const alert = await this.alertCtrl.create({
      header: t['BOOKINGS.CONFIRM_TITLE'],
      message: t[b.paid ? 'BOOKINGS.CONFIRM_PAID_MSG' : 'BOOKINGS.CONFIRM_MSG'],
      buttons: [
        { text: t['COMMON.CANCEL'], role: 'cancel' },
        {
          text: t['BOOKINGS.DELETE'],
          role: 'destructive',
          handler: async () => {
            await this.data.deleteBooking(b.id!);
            this.items = this.items.filter((x) => x.id !== b.id);
            this.toast('BOOKINGS.DELETED_OK');
          }
        }
      ]
    });
    await alert.present();
  }

  // =====================================================================
  // แก้ไข: ขั้นที่ 1 กรอกฟอร์ม -> ขั้นที่ 2 popup สรุปสิ่งที่จะเปลี่ยน -> ยืนยันแล้วค่อยบันทึก
  // =====================================================================
  private toForm(b: Booking): FormState {
    return {
      customerName: b.customerName ?? '',
      contactChannel: b.contactChannel ?? '',
      contactDetail: b.contactDetail ?? '',
      deliveryLocation: b.deliveryLocation ?? '',
      helmets: String(b.helmets ?? ''),
      note: b.note ?? '',
      fuelFine: b.fuelFine ?? 0,
      fuelFineDate: b.fuelFineDate ?? '',
      startDate: b.startDate,
      startTime: b.startTime,
      endDate: b.endDate,
      endTime: b.endTime,
      pricePerDay: b.pricePerDay ?? 0,
      // การจองเก่าที่ไม่เคยเก็บอัตรา: แสดงค่าปัจจุบันของรถ
      ballRate: b.ballRate ?? this.motoRates.get(b.motorcycleId) ?? 0,
      deliveryFee: b.deliveryFee ?? 0,
      discount: b.discount ?? 0,
      deposit: b.deposit ?? 0,
      receivedBy: b.receivedBy ?? ''
    };
  }

  /** ค่าในฟอร์มหลังจัดรูป (trim, แปลงตัวเลข) เพื่อใช้เทียบและบันทึก */
  private normalized(): FormState {
    const f = this.form;
    return {
      customerName: (f.customerName || '').trim(),
      contactChannel: f.contactChannel || '',
      contactDetail: (f.contactDetail || '').trim(),
      deliveryLocation: (f.deliveryLocation || '').trim(),
      helmets: String(f.helmets ?? '').trim(),
      note: (f.note || '').trim(),
      fuelFine: num(f.fuelFine),
      // มีค่าปรับ แต่ยังไม่ระบุวันที่ -> ใช้วันนี้ (วันที่เพิ่มค่าปรับ) ไม่มีค่าปรับ -> ไม่เก็บวันที่
      fuelFineDate: num(f.fuelFine) > 0 ? (f.fuelFineDate || todayIso()) : '',
      startDate: f.startDate,
      startTime: f.startTime,
      endDate: f.endDate,
      endTime: f.endTime,
      pricePerDay: num(f.pricePerDay),
      ballRate: num(f.ballRate),
      deliveryFee: num(f.deliveryFee),
      discount: num(f.discount),
      deposit: num(f.deposit),
      receivedBy: f.receivedBy || ''
    };
  }

  openEdit(b: Booking) {
    this.editing = b;
    this.form = this.toForm(b);
    this.step = 'form';
    this.changes = [];
  }

  get hasFine(): boolean {
    return num(this.form?.fuelFine) > 0;
  }

  /** พิมพ์ค่าปรับ -> ถ้ายังไม่มีวันที่ ใส่วันนี้ให้ (วันที่เพิ่มค่าปรับ) */
  onFineInput() {
    if (num(this.form.fuelFine) > 0 && !this.form.fuelFineDate) this.form.fuelFineDate = todayIso();
  }

  closeEdit() {
    this.editing = null;
    this.step = 'form';
    this.saving = false;
  }

  /** 1 -> '1', 1.5 -> '1.5' */
  fmtDays(n: number): string {
    return String(Math.round(n * 10) / 10);
  }

  get calcDays(): number {
    return this.form ? rentalDays(this.form.startDate, this.form.startTime, this.form.endDate, this.form.endTime) : 0;
  }

  /** ยอดสุทธิ ไม่รวมมัดจำ (เหมือนหน้าจอง) */
  get calcTotal(): number {
    const f = this.form;
    if (!f) return 0;
    return Math.max(0, Math.round(num(f.pricePerDay) * this.calcDays) + num(f.deliveryFee) - num(f.discount));
  }

  get datesInvalid(): boolean {
    return !this.form?.startDate || !this.form?.endDate ||
      !endAfterStart(this.form.startDate, this.form.startTime, this.form.endDate, this.form.endTime);
  }

  /** รถคันเดียวกันถูกจองซ้อนกับรายการอื่น (ไม่นับตัวเอง) */
  get hasConflict(): boolean {
    if (!this.editing || this.datesInvalid) return false;
    return this.items.some((o) =>
      o.id !== this.editing!.id &&
      o.motorcycleId === this.editing!.motorcycleId &&
      bookingsOverlap(this.form, o)
    );
  }

  get canReview(): boolean {
    return !this.datesInvalid && !this.hasConflict;
  }

  private fmt(kind: Kind, v: unknown): string {
    const empty = this.translate.instant('BOOKINGS.EMPTY_VALUE');
    if (kind === 'money') return '฿' + Number(v || 0).toLocaleString();
    if (kind === 'rate') return Number(v || 0).toString();
    if (kind === 'count') return String(Number(v) || 0);
    if (!v && v !== 0) return empty;
    if (kind === 'channel') return this.translate.instant('CONTACT.' + String(v).toUpperCase());
    if (kind === 'receiver') return this.translate.instant('RECEIVER.' + String(v).toUpperCase());
    if (kind === 'date') return formatBe(String(v));
    return String(v);
  }

  private buildChanges(): Change[] {
    const b = this.editing!;
    const orig = this.toForm(b) as any;
    const cur = this.normalized() as any;
    const out: Change[] = [];

    for (const f of FIELDS) {
      if (f.key === 'receivedBy' && !b.paid) continue; // ผู้รับเงินมีความหมายเมื่อรับเงินแล้วเท่านั้น
      const before = f.kind === 'money' ? num(orig[f.key]) : orig[f.key];
      if (before !== cur[f.key]) {
        out.push({
          label: this.translate.instant(f.label),
          before: this.fmt(f.kind, before),
          after: this.fmt(f.kind, cur[f.key])
        });
      }
    }

    // ค่าที่คำนวณใหม่ตามวันที่/ราคา
    if (b.totalDays !== this.calcDays) {
      out.push({
        label: this.translate.instant('BOOKING.TOTAL_DAYS'),
        before: `${this.fmtDays(b.totalDays)} ${this.translate.instant('COMMON.DAYS')}`,
        after: `${this.fmtDays(this.calcDays)} ${this.translate.instant('COMMON.DAYS')}`
      });
    }
    if (b.totalAmount !== this.calcTotal) {
      out.push({
        label: this.translate.instant('PAYMENTS.AMOUNT'),
        before: this.fmt('money', b.totalAmount),
        after: this.fmt('money', this.calcTotal)
      });
    }
    return out;
  }

  review() {
    if (!this.canReview) return;
    this.changes = this.buildChanges();
    this.step = 'review';
  }

  backToForm() {
    this.step = 'form';
  }

  async confirmSave() {
    if (!this.editing || this.changes.length === 0 || this.saving) return;
    this.saving = true;
    try {
      const cur = this.normalized();
      const payload: { [key: string]: any } = {
        customerName: cur.customerName,
        contactChannel: cur.contactChannel,
        contactDetail: cur.contactDetail,
        deliveryLocation: cur.deliveryLocation,
        helmets: cur.helmets,
        note: cur.note,
        fuelFine: cur.fuelFine,
        fuelFineDate: cur.fuelFineDate,
        startDate: cur.startDate,
        startTime: cur.startTime,
        endDate: cur.endDate,
        endTime: cur.endTime,
        pricePerDay: cur.pricePerDay,
        ballRate: cur.ballRate,
        deliveryFee: cur.deliveryFee,
        discount: cur.discount,
        deposit: cur.deposit,
        totalDays: this.calcDays,
        totalAmount: this.calcTotal
      };
      if (this.editing.paid && cur.receivedBy) payload['receivedBy'] = cur.receivedBy;

      await this.data.updateBooking(this.editing.id!, payload);
      Object.assign(this.editing, payload);
      this.items = [...this.items].sort((a, b) =>
        (b.startDate + b.startTime).localeCompare(a.startDate + a.startTime)
      );
      this.closeEdit();
      this.toast('BOOKINGS.SAVED_OK');
    } finally {
      this.saving = false;
    }
  }
}
