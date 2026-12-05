import { Component, Input, forwardRef } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { IonInput } from '@ionic/angular/standalone';
import { formatBe } from '../../core/be-date.pipe';

/**
 * ช่องกรอกวันที่แบบ พ.ศ. (วว/ดด/พพพพ) ไม่ขึ้นกับภาษา/โลแคลของเบราว์เซอร์
 * ค่าที่ติดต่อกับ ngModel เป็น ISO ค.ศ. (YYYY-MM-DD) เหมือนเดิม ไม่ต้องแก้ logic ส่วนอื่น
 * พิมพ์ตัวเลขอย่างเดียว ระบบใส่ / ให้เอง ถ้าพิมพ์ปีน้อยกว่า 2400 จะถือเป็น ค.ศ.
 */
@Component({
  selector: 'app-be-date-input',
  standalone: true,
  imports: [IonInput],
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => BeDateInputComponent), multi: true }],
  styles: [':host { display: contents; }'],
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
    ></ion-input>
  `
})
export class BeDateInputComponent implements ControlValueAccessor {
  @Input() label = '';

  text = '';
  invalid = false;
  disabled = false;
  private onChange: (v: string) => void = () => {};
  private onTouched: () => void = () => {};

  writeValue(iso: string | null): void {
    this.text = formatBe(iso || '');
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
      this.onChange('');
      return;
    }
    const iso = digits.length === 8 ? this.toIso(digits) : '';
    this.invalid = digits.length === 8 && !iso;
    this.onChange(iso);
  }

  onBlur() {
    this.onTouched();
    const digits = this.text.replace(/\D/g, '');
    this.invalid = digits.length > 0 && !this.toIso(digits);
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
