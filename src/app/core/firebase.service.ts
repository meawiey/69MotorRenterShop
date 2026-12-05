import { Injectable } from '@angular/core';
import { FirebaseApp, initializeApp } from 'firebase/app';
import {
  Auth,
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  User
} from 'firebase/auth';
import {
  Firestore,
  getFirestore
} from 'firebase/firestore';
import { environment } from '../../environments/environment';
import { BehaviorSubject, Observable } from 'rxjs';

/**
 * Central place that boots the Firebase JS SDK (v9 modular API).
 * We intentionally do NOT use @angular/fire — plain `firebase` package only,
 * as requested. Auth + Firestore instances are exposed for the rest of the app.
 */
@Injectable({ providedIn: 'root' })
export class FirebaseService {
  readonly app: FirebaseApp;
  readonly auth: Auth;
  readonly db: Firestore;

  private currentUserSubject = new BehaviorSubject<User | null>(null);
  readonly currentUser$: Observable<User | null> = this.currentUserSubject.asObservable();

  private authReadySubject = new BehaviorSubject<boolean>(false);
  readonly authReady$: Observable<boolean> = this.authReadySubject.asObservable();

  constructor() {
    this.app = initializeApp(environment.firebase);
    this.auth = getAuth(this.app);
    this.db = getFirestore(this.app);

    onAuthStateChanged(this.auth, (user) => {
      this.currentUserSubject.next(user);
      this.authReadySubject.next(true);
      if (user) {
        localStorage.setItem('mr_token_present', '1');
      } else {
        localStorage.removeItem('mr_token_present');
      }
    });
  }

  get currentUser(): User | null {
    return this.currentUserSubject.value;
  }

  hasStoredToken(): boolean {
    // Quick synchronous check used by the guard before onAuthStateChanged fires.
    return !!localStorage.getItem('mr_token_present');
  }

  login(email: string, password: string) {
    return signInWithEmailAndPassword(this.auth, email, password);
  }

  logout() {
    return signOut(this.auth);
  }
}
