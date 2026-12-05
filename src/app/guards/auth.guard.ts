import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { FirebaseService } from '../core/firebase.service';
import { filter, map, take } from 'rxjs/operators';

/**
 * Requirement: "ถ้าไม่มี token firebase ให้มา login เสมอ"
 * Wait until Firebase has resolved the auth state once (authReady$),
 * then decide based on whether a user/token is present.
 */
export const authGuard: CanActivateFn = () => {
  const fb = inject(FirebaseService);
  const router = inject(Router);

  return fb.authReady$.pipe(
    filter((ready) => ready === true),
    take(1),
    map(() => {
      if (fb.currentUser) {
        return true;
      }
      return router.createUrlTree(['/login']);
    })
  );
};

/** Prevents an already-logged-in user from seeing the login page again. */
export const guestGuard: CanActivateFn = () => {
  const fb = inject(FirebaseService);
  const router = inject(Router);

  return fb.authReady$.pipe(
    filter((ready) => ready === true),
    take(1),
    map(() => {
      if (fb.currentUser) {
        return router.createUrlTree(['/dashboard']);
      }
      return true;
    })
  );
};
