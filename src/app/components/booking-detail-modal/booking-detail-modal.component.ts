import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges, ViewChild } from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';
import { IonButton, IonIcon, IonLabel, IonModal, IonSegment, IonSegmentButton } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { createOutline } from 'ionicons/icons';
import { BeDatePipe } from '../../core/be-date.pipe';
import { contactLabelKey, receiverLabelKey } from '../../core/booking-options';
import { Booking } from '../../models/booking.model';

/**
 * popup รายละเอียดการจอง ใช้ร่วมกันหน้าตารางเวลาและ dashboard
 * ปิดด้วย modal.dismiss() เสมอ (ไม่ใช่แค่ตั้ง open=false) เพื่อให้ปุ่มปิดทำงานและ modal ไม่ค้างตอนเปลี่ยนหน้า
 */
@Component({
  selector: 'app-booking-detail-modal',
  standalone: true,
  imports: [CommonModule, TranslateModule, BeDatePipe, IonModal, IonButton, IonIcon, IonLabel, IonSegment, IonSegmentButton],
  templateUrl: './booking-detail-modal.component.html'
})
export class BookingDetailModalComponent implements OnChanges {
  @Input() open = false;
  @Input() title = '';
  @Input() subtitle = '';
  @Input() bookings: Booking[] = [];
  /** แสดงปุ่มแก้ไขหรือไม่ */
  @Input() canEdit = true;
  /** shop = มุมมองร้าน (ค่าเริ่มต้น) / customer = มุมมองที่โชว์ลูกค้าได้ (ไม่มีหมายเหตุ ยอดรวมมัดจำ) */
  tab: 'shop' | 'customer' = 'shop';
  @Output() closed = new EventEmitter<void>();
  @Output() edit = new EventEmitter<Booking>();

  @ViewChild(IonModal) private modal?: IonModal;

  readonly contactLabelKey = contactLabelKey;
  readonly receiverLabelKey = receiverLabelKey;

  constructor() {
    addIcons({ createOutline });
  }

  /** เปิด popup ครั้งใหม่ทุกครั้งเริ่มที่แท็บร้านค้า */
  ngOnChanges(c: SimpleChanges) {
    if (c['open'] && this.open) this.tab = 'shop';
  }

  async close() {
    await this.modal?.dismiss();
  }

  /** รอให้ popup ปิดสนิทก่อน แล้วค่อยแจ้งหน้าแม่ให้ไปหน้าแก้ไข */
  async onEdit(b: Booking) {
    await this.modal?.dismiss();
    this.edit.emit(b);
  }
}
