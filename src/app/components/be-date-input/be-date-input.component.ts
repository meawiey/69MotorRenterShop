import { CommonModule } from '@angular/common';
import { Component, Input, forwardRef } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { IonInput, IonModal, IonButton, IonIcon } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { calendarOutline, chevronBackOutline, chevronForwardOutline, playBackOutline, playForwardOutline } from 'ionicons/icons';
import { beYear, formatBe } from '../../core/be-date.pipe';
import { monthDays, todayIso } from '../../core/date-utils';

/**
 * ช่องกรอกวันที่แบบ พ.ศ. (วว/ดด/พพพพ) ไม่ขึ้นกับภาษา/โลแคลของเบราว์เซอร์
 * ค่าที่ติดต่อกับ ngModel เป็น ISO ค.ศ. (YYYY-MM-DD) เหมือนเดิม ไม่ต้องแก้ logic ส่วนอื่น
 * พิมพ์ตัวเลขอย่างเดียว ระบบใส่ / ให้เอง ถ้าพิมพ์ปีน้อยกว่า 2400 จะถือเป็น ค.ศ.
 */
@Component({
  selector: 'app-be-date-input',
  standalone: true,
  imports: [CommonModule, IonInput, IonModal, IonButton, IonIcon],
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => BeDateInputComponent), multi: true }],
  styles: [`
    :host { display: contents; }
    .dp { padding: 12px 12px 8px; }
    .dp-title { font-size: 13px; color: #6b7280; text-align: center; margin-bottom: 4px; }
    .dp-nav { display: flex; align-items: center; justify-content: space-between; margin-bottom: 4px; }
    .dp-nav strong { flex: 1; text-align: center; font-size: 15px; }
    .dp-grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: 4px; }
    .dp-dow { text-align: center; font-size: 12px; color: #9ca3af; padding: 4px 0; }
    .dp-blank { aspect-ratio: 1; }
    .dp-day {
      aspect-ratio: 1; border: 0; border-radius: 10px; background: #f3f4f6; color: #111827;
      font-size: 15px; font-family: inherit; cursor: pointer; min-height: 40px;
    }
    .dp-day:hover { background: #e0e7ff; }
    .dp-day.today { outline: 2px solid #6366f1; outline-offset: -2px; }
    .dp-day.sel { background: #3b82f6; color: #fff; font-weight: 700; }
    .dp-actions { display: flex; justify-content: space-between; margin-top: 6px; }
  `],
  template: `
    <ion-input
      type="text"
      inputmode="numeric"
      maxlength="10"
      placeholder="วว/ดด/พ.ศ."
      [label]="label"
      labelPlacement="stacked"
      [value]="text"
      [disabled]="disabled"
      [errorText]="'วันที่ไม่ถูกต้อง'"
      [class.ion-invalid]="invalid"
      [class.ion-touched]="invalid"
      (ionInput)="onInput($event)"
      (ionBlur)="onBlur()"
    >
      <ion-button slot="end" fill="clear" size="default" aria-label="เลือกวันที่จากปฏิทิน" [disabled]="disabled" (click)="openPicker()">
        <ion-icon slot="icon-only" name="calendar-outline"></ion-icon>
      </ion-button>
    </ion-input>

    <ion-modal class="date-picker-modal" [isOpen]="pickerOpen" (didDismiss)="pickerOpen = false">
      <ng-template>
        <div class="dp">
          <div class="dp-title">{{ label }}</div>

          <div class="dp-nav">
            <ion-button fill="clear" size="small" (click)="shiftYear(-1)" aria-label="ปีก่อน"><ion-icon slot="icon-only" name="play-back-outline"></ion-icon></ion-button>
            <ion-button fill="clear" size="small" (click)="shiftMonth(-1)" aria-label="เดือนก่อน"><ion-icon slot="icon-only" name="chevron-back-outline"></ion-icon></ion-button>
            <strong>{{ monthNames[viewMonth0] }} {{ beYearOf(viewYear) }}</strong>
            <ion-button fill="clear" size="small" (click)="shiftMonth(1)" aria-label="เดือนถัดไป"><ion-icon slot="icon-only" name="chevron-forward-outline"></ion-icon></ion-button>
            <ion-button fill="clear" size="small" (click)="shiftYear(1)" aria-label="ปีถัดไป"><ion-icon slot="icon-only" name="play-forward-outline"></ion-icon></ion-button>
          </div>

          <div class="dp-grid">
            <div class="dp-dow" *ngFor="let w of weekdays">{{ w }}</div>
            <ng-container *ngFor="let c of cells">
              <div *ngIf="!c.iso" class="dp-blank"></div>
              <button *ngIf="c.iso" type="button" class="dp-day"
                      [class.sel]="c.iso === selectedIso" [class.today]="c.iso === today"
                      (click)="pick(c.iso)">{{ c.n }}</button>
            </ng-container>
          </div>

          <div class="dp-actions">
            <ion-button fill="clear" size="small" color="medium" (click)="clearValue()">ล้างค่า</ion-button>
            <ion-button fill="clear" size="small" (click)="pick(today)">วันนี้</ion-button>
            <ion-button fill="clear" size="small" color="medium" (click)="pickerOpen = false">ปิด</ion-button>
          </div>
        </div>
      </ng-template>
    </ion-modal>
  `
})
export class BeDateInputComponent implements ControlValueAccessor {
  @Input() label = '';

  text = '';
  invalid = false;
  disabled = false;

  // ---------- ปฏิทินเลือกวัน (แสดงปีเป็น พ.ศ.) ----------
  pickerOpen = false;
  today = todayIso();
  selectedIso = '';
  viewYear = new Date().getFullYear();
  viewMonth0 = new Date().getMonth();
  cells: { iso: string; n: number }[] = [];
  readonly beYearOf = beYear;
  readonly monthNames = Array.from({ length: 12 }, (_, i) =>
    new Date(2023, i, 1).toLocaleDateString('th-TH', { month: 'long' }));
  readonly weekdays = Array.from({ length: 7 }, (_, i) =>
    new Date(2023, 0, 1 + i).toLocaleDateString('th-TH', { weekday: 'short' }));

  private value = '';

  private onChange: (v: string) => void = () => {};
  private onTouched: () => void = () => {};

  writeValue(iso: string | null): void {
    this.value = iso || '';
    this.text = formatBe(this.value);
    this.invalid = false;
  }
  registerOnChange(fn: any): void { this.onChange = fn; }
  registerOnTouched(fn: any): void { this.onTouched = fn; }
  setDisabledState(d: boolean): void { this.disabled = d; }

  onInput(ev: any) {
    const digits = String(ev.detail?.value ?? '').replace(/\D/g, '').slice(0, 8);
    let t = digits;
    if (digits.length > 4) t = digits.slice(0, 2) + '/' + digits.slice(2, 4) + '/' + digits.slice(4);
    else if (digits.length > 2) t = digits.slice(0, 2) + '/' + digits.slice(2);
    this.text = t;
    // บังคับค่าใน input ให้เป็นรูปแบบที่จัดแล้ว
    if (ev.target && ev.target.value !== t) ev.target.value = t;

    if (digits.length === 0) {
      this.invalid = false;
      this.value = '';
      this.onChange('');
      return;
    }
    const iso = digits.length === 8 ? this.toIso(digits) : '';
    this.invalid = digits.length === 8 && !iso;
    this.value = iso;
    this.onChange(iso);
  }

  onBlur() {
    this.onTouched();
    const digits = this.text.replace(/\D/g, '');
    this.invalid = digits.length > 0 && !this.toIso(digits);
  }

  constructor() {
    addIcons({ calendarOutline, chevronBackOutline, chevronForwardOutline, playBackOutline, playForwardOutline });
  }

  openPicker() {
    this.today = todayIso();
    this.selectedIso = this.value;
    const base = this.value || this.today;
    this.viewYear = Number(base.slice(0, 4));
    this.viewMonth0 = Number(base.slice(5, 7)) - 1;
    this.buildCells();
    this.pickerOpen = true;
  }

  shiftMonth(n: number) {
    this.viewMonth0 += n;
    if (this.viewMonth0 < 0) { this.viewMonth0 = 11; this.viewYear--; }
    if (this.viewMonth0 > 11) { this.viewMonth0 = 0; this.viewYear++; }
    this.buildCells();
  }

  shiftYear(n: number) {
    this.viewYear += n;
    this.buildCells();
  }

  private buildCells() {
    const lead = new Date(this.viewYear, this.viewMonth0, 1).getDay();
    const cells: { iso: string; n: number }[] = [];
    for (let i = 0; i < lead; i++) cells.push({ iso: '', n: 0 });
    monthDays(this.viewYear, this.viewMonth0).forEach((iso) => cells.push({ iso, n: Number(iso.slice(8)) }));
    this.cells = cells;
  }

  pick(iso: string) {
    this.value = iso;
    this.text = formatBe(iso);
    this.invalid = false;
    this.onChange(iso);
    this.onTouched();
    this.pickerOpen = false;
  }

  clearValue() {
    this.pick('');
  }

  private toIso(d: string): string {
    if (d.length !== 8) return '';
    const day = Number(d.slice(0, 2));
    const mon = Number(d.slice(2, 4));
    let year = Number(d.slice(4));
    if (year >= 2400) year -= 543;
    const dt = new Date(year, mon - 1, day);
    if (dt.getFullYear() !== year || dt.getMonth() !== mon - 1 || dt.getDate() !== day) return '';
    return `${String(year).padStart(4, '0')}-${String(mon).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  }
}
