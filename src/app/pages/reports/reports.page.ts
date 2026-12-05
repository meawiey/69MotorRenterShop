import { BeDateInputComponent } from '../../components/be-date-input/be-date-input.component';
import { BeDatePipe, formatBe, formatBeMonth } from '../../core/be-date.pipe';
import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslateModule } from '@ngx-translate/core';
import { IonItem, IonInput, IonButton, IonIcon } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { statsChartOutline, walletOutline, receiptOutline } from 'ionicons/icons';
import { DataService } from '../../core/data.service';
import { RECEIVERS, receiverLabelKey } from '../../core/booking-options';
import { Booking } from '../../models/booking.model';
import { addDays, isoToDate, todayIso } from '../../core/date-utils';
import { PageHeaderComponent } from '../../components/page-header/page-header.component';

interface ReceiverIncome { key: string; labelKey: string; amount: number; count: number; }

interface ModelIncome { model: string; amount: number; pct: number; color: string; }

@Component({
  selector: 'app-reports',
  standalone: true,
  imports: [BeDateInputComponent, BeDatePipe, CommonModule, FormsModule, TranslateModule, IonItem, IonInput, IonButton, IonIcon, PageHeaderComponent],
  templateUrl: './reports.page.html',
  styleUrls: ['./reports.page.scss']
})
export class ReportsPage implements OnInit {
  fromDate = addDays(todayIso(), -30);
  toDate = todayIso();

  allBookings: Booking[] = [];
  paidBookings: Booking[] = [];
  totalIncome = 0;
  byModel: ModelIncome[] = [];
  byReceiver: ReceiverIncome[] = [];
  donutGradient = '';

  constructor(private data: DataService) {
    addIcons({ statsChartOutline, walletOutline, receiptOutline });
  }

  async ngOnInit() {
    this.allBookings = await this.data.getAllBookings();
    this.run();
  }

  run() {
    const fromTime = isoToDate(this.fromDate).getTime();
    const toTime = isoToDate(this.toDate).getTime() + 24 * 60 * 60 * 1000 - 1;

    this.paidBookings = this.allBookings.filter(
      (b) => b.paid && b.paidAt && b.paidAt >= fromTime && b.paidAt <= toTime
    );

    this.totalIncome = this.paidBookings.reduce((sum, b) => sum + (b.totalAmount || 0), 0);

    // สรุปยอดเงินแต่ละคน (ยอดสุทธิ ไม่รวมมัดจำ เหมือนยอดรวมด้านบน)
    const rows: ReceiverIncome[] = RECEIVERS.map((r) => ({
      key: r, labelKey: receiverLabelKey(r), amount: 0, count: 0
    }));
    const unknown: ReceiverIncome = { key: 'unknown', labelKey: receiverLabelKey(null), amount: 0, count: 0 };
    this.paidBookings.forEach((b) => {
      const row = rows.find((x) => x.key === b.receivedBy) || unknown;
      row.amount += b.totalAmount || 0;
      row.count += 1;
    });
    // รายการเก่าที่รับเงินไว้ก่อนมีช่องผู้รับเงิน จะโชว์แถว "ไม่ระบุ" เฉพาะเมื่อมีข้อมูล
    this.byReceiver = unknown.count > 0 ? [...rows, unknown] : rows;

    const map = new Map<string, number>();
    this.paidBookings.forEach((b) => {
      map.set(b.motorcycleModel, (map.get(b.motorcycleModel) || 0) + (b.totalAmount || 0));
    });

    const colors = ['#22c55e', '#3b82f6', '#f97316', '#ec4899', '#8b5cf6', '#06b6d4', '#eab308'];
    let idx = 0;
    let cursor = 0;
    const stops: string[] = [];
    this.byModel = Array.from(map.entries()).map(([model, amount]) => {
      const pct = this.totalIncome ? Math.round((amount / this.totalIncome) * 100) : 0;
      const color = colors[idx % colors.length];
      const start = cursor;
      cursor += pct;
      stops.push(`${color} ${start}% ${cursor}%`);
      idx++;
      return { model, amount, pct, color };
    }).sort((a, b) => b.amount - a.amount);

    this.donutGradient = stops.length ? `conic-gradient(${stops.join(',')})` : '#e5e7eb';
  }
}
