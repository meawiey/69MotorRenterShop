import { Injectable } from '@angular/core';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  DocumentSnapshot,
  endBefore,
  getDoc,
  getDocs,
  limit,
  limitToLast,
  orderBy,
  query,
  QueryConstraint,
  startAfter,
  updateDoc,
  where
} from 'firebase/firestore';
import { FirebaseService } from './firebase.service';
import { Motorcycle, DateFieldType } from '../models/motorcycle.model';
import { Booking, ReceivedBy } from '../models/booking.model';

@Injectable({ providedIn: 'root' })
export class DataService {
  constructor(private fbSvc: FirebaseService) {}

  // ---------- Motorcycles ----------
  private get motoCol() {
    return collection(this.fbSvc.db, 'motorcycles');
  }

  async getAllMotorcycles(): Promise<Motorcycle[]> {
    const snap = await getDocs(query(this.motoCol, orderBy('model')));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Motorcycle) }));
  }

  async getMotorcycle(id: string): Promise<Motorcycle | null> {
    const ref = doc(this.fbSvc.db, 'motorcycles', id);
    const snap = await getDoc(ref);
    return snap.exists() ? ({ id: snap.id, ...(snap.data() as Motorcycle) }) : null;
  }

  async addMotorcycle(m: Motorcycle): Promise<string> {
    const payload = { ...m, status: m.status || 'available', createdAt: Date.now(), updatedAt: Date.now() };
    const ref = await addDoc(this.motoCol, payload);
    return ref.id;
  }

  async updateMotorcycle(id: string, changes: { [key: string]: any }): Promise<void> {
    const ref = doc(this.fbSvc.db, 'motorcycles', id);
    await updateDoc(ref, { ...changes, updatedAt: Date.now() });
  }

  async deleteMotorcycle(id: string): Promise<void> {
    await deleteDoc(doc(this.fbSvc.db, 'motorcycles', id));
  }

  // ---------- ประเภทวันที่ที่เพิ่มเอง (ใช้ร่วมกันทุกคัน) ----------
  private get dateTypeCol() {
    return collection(this.fbSvc.db, 'dateFieldTypes');
  }

  async getDateFieldTypes(): Promise<DateFieldType[]> {
    const snap = await getDocs(query(this.dateTypeCol, orderBy('createdAt')));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as DateFieldType) }));
  }

  async addDateFieldType(nameTh: string, nameEn: string): Promise<DateFieldType> {
    const payload = { nameTh, nameEn, createdAt: Date.now() };
    const ref = await addDoc(this.dateTypeCol, payload);
    return { id: ref.id, ...payload };
  }

  async deleteDateFieldType(id: string): Promise<void> {
    await deleteDoc(doc(this.fbSvc.db, 'dateFieldTypes', id));
  }

  // ---------- Bookings ----------
  private get bookingCol() {
    return collection(this.fbSvc.db, 'bookings');
  }

  async getAllBookings(): Promise<Booking[]> {
    const snap = await getDocs(query(this.bookingCol, orderBy('startDate')));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Booking) }));
  }

  async getBookingsForMotorcycle(motorcycleId: string): Promise<Booking[]> {
    const snap = await getDocs(
      query(this.bookingCol, where('motorcycleId', '==', motorcycleId), orderBy('startDate'))
    );
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Booking) }));
  }

  async addBooking(b: Booking): Promise<string> {
    const payload = { ...b, paid: !!b.paid, createdAt: Date.now() };
    const ref = await addDoc(this.bookingCol, payload);
    return ref.id;
  }

  async updateBooking(id: string, changes: { [key: string]: any }): Promise<void> {
    const ref = doc(this.fbSvc.db, 'bookings', id);
    await updateDoc(ref, changes);
  }

  async deleteBooking(id: string): Promise<void> {
    await deleteDoc(doc(this.fbSvc.db, 'bookings', id));
  }

  /** รับเงินแล้ว พร้อมระบุว่าใครรับ (เหมียว / ร้าน) */
  async markBookingPaid(id: string, receivedBy: ReceivedBy): Promise<number> {
    const ref = doc(this.fbSvc.db, 'bookings', id);
    const paidAt = Date.now();
    await updateDoc(ref, { paid: true, paidAt, receivedBy });
    return paidAt;
  }

  /**
   * Cursor-paginated bookings list (10 per page) for the "payments" page.
   * direction: 'next' uses startAfter(lastDoc), 'prev' uses endBefore + limitToLast.
   */
  async getBookingsPage(opts: {
    pageSize: number;
    cursor?: DocumentSnapshot | null;
    direction?: 'next' | 'prev';
  }): Promise<{ items: Booking[]; docs: DocumentSnapshot[] }> {
    const constraints: QueryConstraint[] = [orderBy('createdAt', 'desc')];

    if (opts.cursor && opts.direction === 'next') {
      constraints.push(startAfter(opts.cursor));
      constraints.push(limit(opts.pageSize));
    } else if (opts.cursor && opts.direction === 'prev') {
      constraints.push(endBefore(opts.cursor));
      constraints.push(limitToLast(opts.pageSize));
    } else {
      constraints.push(limit(opts.pageSize));
    }

    const snap = await getDocs(query(this.bookingCol, ...constraints));
    const items = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Booking) }));
    return { items, docs: snap.docs };
  }
}
