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
import { Motorcycle } from '../../models/motorcycle.model';
import { isoToDate, todayIso } from '../../core/date-utils';
import { PageHeaderComponent } from '../../components/page-header/page-header.component';

interface ReceiverIncome { key: string; labelKey: string; amount: number; count: number; }

/** ยอดรายคัน (ไม่รวมค่าส่ง) และส่วนของบอล */
interface BikeSplit { label: string; base: number; rate: number; ball: number; count: number; days: number; }

interface Settlement {
  bikes: BikeSplit[];
  delivery: number;   // ค่าส่งทั้งหมด -> เหมียว
  ball: number;       // ส่วนของบอล
  baseTotal: number;  // ผลรวมค่าเช่าไม่รวมค่าส่ง
  pool: number;       // ยอดรวมหลังหักค่าส่งและส่วนของบอล
  meowHalf: number;   // ครึ่งของเหมียว (ปัดขึ้นเป็นบาทเต็ม)
  shopHalf: number;   // ครึ่งของร้าน (ปัดลง) meowHalf + shopHalf = pool
  meow: number;       // ค่าส่ง + meowHalf
  shop: number;       // shopHalf
  total: number;      // บอล + เหมียว + ร้าน (ต้องเท่ากับรายรับรวม)
}

type PersonKey = 'ball' | 'meow' | 'shop';

/** ภาพรวมของแต่ละคน: เงินที่ถือไว้ (รับมาจริง) เทียบกับเงินที่ควรได้ */
interface PersonBalance {
  key: PersonKey;
  labelKey: string;
  held: number;     // เงินที่ตัวเองรับมาจากลูกค้า
  due: number;      // เงินที่ควรได้
  diff: number;     // held - due : บวก = ถือเกิน ต้องจ่ายออก, ลบ = ถือขาด ต้องได้รับ
}

interface Transfer { from: PersonKey; to: PersonKey; amount: number; }

interface ModelIncome { model: string; amount: number; pct: number; color: string; }

@Component({
  selector: 'app-reports',
  standalone: true,
  imports: [BeDateInputComponent, BeDatePipe, CommonModule, FormsModule, TranslateModule, IonItem, IonInput, IonButton, IonIcon, PageHeaderComponent],
  templateUrl: './reports.page.html',
  styleUrls: ['./reports.page.scss']
})
export class ReportsPage implements OnInit {
  fromDate = todayIso();
  toDate = todayIso();

  allBookings: Booking[] = [];
  paidBookings: Booking[] = [];
  totalIncome = 0;
  byModel: ModelIncome[] = [];
  byReceiver: ReceiverIncome[] = [];
  donutGradient = '';
  settlement: Settlement = { bikes: [], delivery: 0, ball: 0, baseTotal: 0, pool: 0, meowHalf: 0, shopHalf: 0, meow: 0, shop: 0, total: 0 };
  balances: PersonBalance[] = [];
  transfers: Transfer[] = [];
  unknownHeld = 0; // ยอดของรายการเก่าที่ไม่ระบุผู้รับเงิน (ไม่นำมาคิดโอน)
  private rates = new Map<string, number>();

  constructor(private data: DataService) {
    addIcons({ statsChartOutline, walletOutline, receiptOutline });
  }

  async ngOnInit() {
    const [bookings, motos] = await Promise.all([this.data.getAllBookings(), this.data.getAllMotorcycles()]);
    this.allBookings = bookings;
    motos.forEach((m: Motorcycle) => this.rates.set(m.id!, Number(m.ballRate) || 0));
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

    this.buildSettlement();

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

  /**
   * แบ่งเงิน (เฉพาะรายการที่รับเงินแล้วในช่วงที่เลือก ไม่รวมมัดจำ)
   *  - ต่อการจอง: base = ยอดสุทธิ - ค่าส่ง ; ส่วนบอล = ปัดขึ้นเป็นบาทเต็ม(base x อัตราของรถคันนั้น)
   *  - ค่าส่งทั้งหมด -> เหมียว
   *  - pool = ผลรวม(base - ส่วนบอล) แล้วหาร 2 : เหมียวครึ่ง ร้านครึ่ง
   */
  private buildSettlement() {
    const bikes = new Map<string, BikeSplit>();
    let delivery = 0, ball = 0, pool = 0, baseTotal = 0;
    this.paidBookings.forEach((b) => {
      const d = Math.min(b.deliveryFee || 0, b.totalAmount || 0);
      const base = Math.max(0, (b.totalAmount || 0) - d);
      const rate = this.rates.get(b.motorcycleId) || 0;
      // toFixed กันเศษทศนิยมลอยตัว เช่น 1000 x 0.133 = 133.00000000000003 จะได้ไม่ถูกปัดขึ้นเป็น 134
      const share = Math.ceil(Number((base * rate).toFixed(6)));
      delivery += d;
      ball += share;
      pool += base - share;
      baseTotal += base;
      const key = b.motorcycleId;
      const row = bikes.get(key) || { label: `${b.motorcycleModel} · ${b.motorcyclePlate}`, base: 0, rate, ball: 0, count: 0, days: 0 };
      row.base += base;
      row.days += b.totalDays || 0;
      row.ball += share;
      row.count += 1;
      bikes.set(key, row);
    });
    // หาร 2 ไม่ลงตัว (เศษ .5): เหมียวปัดขึ้น ร้านปัดลง เป็นบาทเต็ม ผลรวมยังเท่าเดิม
    const meowHalf = Math.ceil(pool / 2);
    const shopHalf = pool - meowHalf;
    this.settlement = {
      bikes: Array.from(bikes.values()).sort((a, b) => a.label.localeCompare(b.label)),
      delivery, ball, baseTotal, pool, meowHalf, shopHalf,
      meow: delivery + meowHalf,
      shop: shopHalf,
      total: ball + delivery + pool
    };
    this.buildTransfers();
  }

  /**
   * ใครต้องจ่ายใคร: เทียบ "เงินที่ถือไว้จริง" (ตามผู้รับเงินของแต่ละรายการ) กับ "เงินที่ควรได้"
   * บอลไม่ได้รับเงินจากลูกค้าเอง จึงถือ 0 เสมอ
   * ใครถือเกิน (diff > 0) จ่ายให้คนที่ถือขาด (diff < 0) จนครบ
   */
  private buildTransfers() {
    let meowHeld = 0, shopHeld = 0, unknown = 0;
    this.paidBookings.forEach((b) => {
      const amt = b.totalAmount || 0;
      if (b.receivedBy === 'meow') meowHeld += amt;
      else if (b.receivedBy === 'shop') shopHeld += amt;
      else unknown += amt;
    });
    this.unknownHeld = unknown;

    const s = this.settlement;
    const mk = (key: PersonKey, labelKey: string, held: number, due: number): PersonBalance =>
      ({ key, labelKey, held, due, diff: held - due });
    this.balances = [
      mk('ball', 'REPORTS.BALL', 0, s.ball),
      mk('meow', 'REPORTS.MEOW', meowHeld, s.meow),
      mk('shop', 'REPORTS.SHOP', shopHeld, s.shop)
    ];

    const payers = this.balances.filter((p) => p.diff > 0).map((p) => ({ key: p.key, left: p.diff })).sort((a, b) => b.left - a.left);
    const takers = this.balances.filter((p) => p.diff < 0).map((p) => ({ key: p.key, left: -p.diff })).sort((a, b) => b.left - a.left);
    const out: Transfer[] = [];
    let i = 0, j = 0;
    while (i < payers.length && j < takers.length) {
      const amount = Math.min(payers[i].left, takers[j].left);
      if (amount > 0) out.push({ from: payers[i].key, to: takers[j].key, amount });
      payers[i].left -= amount;
      takers[j].left -= amount;
      if (payers[i].left <= 0) i++;
      if (takers[j].left <= 0) j++;
    }
    this.transfers = out;
  }

  labelOf(k: PersonKey): string {
    return k === 'ball' ? 'REPORTS.BALL' : k === 'meow' ? 'REPORTS.MEOW' : 'REPORTS.SHOP';
  }
}
