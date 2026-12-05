import { Pipe, PipeTransform } from '@angular/core';

/** ปี ค.ศ. -> พ.ศ. */
export function beYear(y: number): number {
  return y + 543;
}

/** '2026-12-05' -> '05/12/2569' (เก็บใน Firestore เป็น ค.ศ. ISO เหมือนเดิม แสดงผลเป็น พ.ศ.) */
export function formatBe(iso: string | null | undefined): string {
  if (!iso) return '';
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!m) return iso;
  return `${m[3]}/${m[2]}/${beYear(Number(m[1]))}`;
}

/** เดือน-ปี แบบ พ.ศ. เช่น 12/2569 */
export function formatBeMonth(year: number, month0: number): string {
  return `${String(month0 + 1).padStart(2, '0')}/${beYear(year)}`;
}

@Pipe({ name: 'beDate', standalone: true })
export class BeDatePipe implements PipeTransform {
  transform(iso: string | null | undefined): string {
    return formatBe(iso);
  }
}
