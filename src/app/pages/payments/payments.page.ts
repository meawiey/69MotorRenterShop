import { BeDatePipe, formatBe, formatBeMonth } from '../../core/be-date.pipe';
import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { IonButton, IonIcon, IonBadge, IonSpinner, AlertController } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { cashOutline, chevronBackOutline, chevronForwardOutline } from 'ionicons/icons';
import { DocumentSnapshot } from 'firebase/firestore';
import { DataService } from '../../core/data.service';
import { Booking, ReceivedBy } from '../../models/booking.model';
import { RECEIVERS, receiverLabelKey } from '../../core/booking-options';
import { firstValueFrom } from 'rxjs';
import { PageHeaderComponent } from '../../components/page-header/page-header.component';

const PAGE_SIZE = 10;

@Component({
  selector: 'app-payments',
  standalone: true,
  imports: [BeDatePipe, CommonModule, TranslateModule, IonButton, IonIcon, IonBadge, IonSpinner, PageHeaderComponent],
  templateUrl: './payments.page.html',
  styleUrls: ['./payments.page.scss']
})
export class PaymentsPage implements OnInit {
  items: Booking[] = [];
  docs: DocumentSnapshot[] = [];
  pageStack: DocumentSnapshot[][] = []; // history of doc-sets per page for "prev"
  loading = true;
  hasNext = false;
  hasPrev = false;

  constructor(
    private data: DataService,
    private alertCtrl: AlertController,
    private translate: TranslateService
  ) {
    addIcons({ cashOutline, chevronBackOutline, chevronForwardOutline });
  }

  async ngOnInit() {
    await this.loadFirst();
  }

  async loadFirst() {
    this.loading = true;
    const res = await this.data.getBookingsPage({ pageSize: PAGE_SIZE });
    this.items = res.items;
    this.docs = res.docs;
    this.pageStack = [res.docs];
    this.hasPrev = false;
    this.hasNext = res.items.length === PAGE_SIZE;
    this.loading = false;
  }

  async next() {
    if (!this.docs.length) return;
    this.loading = true;
    const lastDoc = this.docs[this.docs.length - 1];
    const res = await this.data.getBookingsPage({ pageSize: PAGE_SIZE, cursor: lastDoc, direction: 'next' });
    if (res.items.length > 0) {
      this.pageStack.push(res.docs);
      this.items = res.items;
      this.docs = res.docs;
    }
    this.hasNext = res.items.length === PAGE_SIZE;
    this.hasPrev = this.pageStack.length > 1;
    this.loading = false;
  }

  async prev() {
    if (this.pageStack.length <= 1) return;
    this.loading = true;
    this.pageStack.pop();
    const prevDocs = this.pageStack[this.pageStack.length - 1];
    this.docs = prevDocs;
    this.items = prevDocs.map((d) => ({ id: d.id, ...(d.data() as Booking) }));
    this.hasPrev = this.pageStack.length > 1;
    this.hasNext = true;
    this.loading = false;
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
