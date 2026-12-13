import { BeDatePipe, formatBe, formatBeMonth } from '../../core/be-date.pipe';
import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { IonButton, IonIcon, IonBadge, IonSpinner, IonChip, AlertController } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { cashOutline, chevronBackOutline, chevronForwardOutline } from 'ionicons/icons';
import { DataService } from '../../core/data.service';
import { Booking, ReceivedBy } from '../../models/booking.model';
import { RECEIVERS, receiverLabelKey } from '../../core/booking-options';
import { firstValueFrom } from 'rxjs';
import { PageHeaderComponent } from '../../components/page-header/page-header.component';

const PAGE_SIZE = 10;
type Filter = 'all' | 'unpaid' | 'paid';

@Component({
  selector: 'app-payments',
  standalone: true,
  imports: [BeDatePipe, CommonModule, TranslateModule, IonButton, IonIcon, IonBadge, IonSpinner, IonChip, PageHeaderComponent],
  templateUrl: './payments.page.html',
  styleUrls: ['./payments.page.scss']
})
export class PaymentsPage implements OnInit {
  all: Booking[] = [];
  loading = true;
  filter: Filter = 'all';
  page = 1;
  readonly pageSize = PAGE_SIZE;

  constructor(
    private data: DataService,
    private alertCtrl: AlertController,
    private translate: TranslateService
  ) {
    addIcons({ cashOutline, chevronBackOutline, chevronForwardOutline });
  }

  async ngOnInit() {
    await this.load();
  }

  /** โหลดทั้งหมดครั้งเดียว แล้วกรอง/เรียง/แบ่งหน้าในหน้านี้ (ข้อมูลหลักร้อย-หลักพัน ไม่ต้องใช้ index เพิ่มใน Firestore) */
  async load() {
    this.loading = true;
    try {
      const all = await this.data.getAllBookings();
      // วันที่เริ่มจองล่าสุดอยู่บนสุด
      this.all = all.sort((a, b) => (b.startDate + b.startTime).localeCompare(a.startDate + a.startTime));
    } finally {
      this.loading = false;
    }
  }

  setFilter(f: Filter) {
    this.filter = f;
    this.page = 1;
  }

  count(f: Filter): number {
    if (f === 'paid') return this.all.filter((b) => b.paid).length;
    if (f === 'unpaid') return this.all.filter((b) => !b.paid).length;
    return this.all.length;
  }

  get filtered(): Booking[] {
    if (this.filter === 'paid') return this.all.filter((b) => b.paid);
    if (this.filter === 'unpaid') return this.all.filter((b) => !b.paid);
    return this.all;
  }

  get totalPages(): number {
    return Math.max(1, Math.ceil(this.filtered.length / this.pageSize));
  }

  get items(): Booking[] {
    if (this.page > this.totalPages) this.page = this.totalPages;
    const start = (this.page - 1) * this.pageSize;
    return this.filtered.slice(start, start + this.pageSize);
  }

  goPage(p: number) {
    this.page = Math.min(Math.max(1, p), this.totalPages);
    window.scrollTo({ top: 0 });
  }

  /** กดรับเงิน: เลือกว่าใครรับ (เหมียว/ร้าน) แล้วยืนยันในหน้าต่างเดียว */
  async receivePayment(b: Booking) {
    const keys = [
      'PAYMENTS.CONFIRM_TITLE', 'PAYMENTS.CONFIRM_MSG', 'PAYMENTS.CONFIRM_RECEIVE',
      'COMMON.CANCEL', ...RECEIVERS.map((r) => 'RECEIVER.' + r.toUpperCase() + '_RECEIVED')
    ];
    const t = await firstValueFrom(this.translate.get(keys));

    const alert = await this.alertCtrl.create({
      header: t['PAYMENTS.CONFIRM_TITLE'],
      message: t['PAYMENTS.CONFIRM_MSG'],
      inputs: RECEIVERS.map((r) => ({
        type: 'radio' as const,
        label: t['RECEIVER.' + r.toUpperCase() + '_RECEIVED'],
        value: r
      })),
      buttons: [
        { text: t['COMMON.CANCEL'], role: 'cancel' },
        {
          text: t['PAYMENTS.CONFIRM_RECEIVE'],
          handler: (value: ReceivedBy | undefined) => {
            if (!value) return false; // ต้องเลือกผู้รับเงินก่อน
            this.pay(b, value);
            return true;
          }
        }
      ]
    });
    await alert.present();
  }

  private async pay(b: Booking, receivedBy: ReceivedBy) {
    const paidAt = await this.data.markBookingPaid(b.id!, receivedBy);
    b.paid = true;
    b.paidAt = paidAt;
    b.receivedBy = receivedBy;
  }

  labelKey(b: Booking): string {
    return receiverLabelKey(b.receivedBy);
  }
}
