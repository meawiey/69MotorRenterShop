# ระบบเช่ารถจักรยานยนต์ (Motorcycle Rental System)

Ionic + Angular (standalone components) web app using the **raw Firebase JS SDK**
(no `@angular/fire`) for Authentication and Firestore. Responsive for both
desktop (PC) and mobile. Supports Thai (`th`) and English (`en`).

## 1. Install dependencies

```bash
npm install
```

## 2. Configure Firebase

1. Create a project at https://console.firebase.google.com
2. Enable **Authentication -> Sign-in method -> Email/Password**
3. Enable **Firestore Database**
4. Create at least one user under Authentication -> Users (email + password) -
   this app has no public sign-up page, only login, matching the request.
5. Copy your web app config (Project settings -> General -> Your apps -> SDK
   setup and configuration) into:
   - `src/environments/environment.ts`
   - `src/environments/environment.prod.ts`

```ts
export const environment = {
  production: false,
  firebase: {
    apiKey: '...',
    authDomain: '...',
    projectId: '...',
    storageBucket: '...',
    messagingSenderId: '...',
    appId: '...'
  }
};
```

## 3. Firestore structure

Two top-level collections are used (created automatically the first time you
add data through the app):

- `motorcycles` - { model, plate, color, pricePerDay, status
  ('available'|'rented'|'repair'), insuranceExpiry, oilChangeDate }
- `bookings` - { motorcycleId, motorcycleModel, motorcyclePlate,
  customerName, startDate, startTime, endDate, endTime, pricePerDay,
  totalDays, deliveryFee, deposit, totalAmount, paid, paidAt, createdAt }

### Suggested Firestore security rules (starting point - tighten before production)

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if request.auth != null;
    }
  }
}
```

## 4. Run locally

```bash
npm start
# or
npx ng serve -o
```

The app opens at `http://localhost:4200`. Because there is no stored Firebase
session yet, you will always land on **/login** first - this is by design
(requirement: no token => always show login).

## 5. Build for production

```bash
npx ng build --configuration production
```

Output is written to `dist/moto-rental`. Deploy the contents of that folder to
any static host (Firebase Hosting, Netlify, etc.) or run through Capacitor if
you also want native iOS/Android builds later (the project already uses the
Ionic component library, so adding Capacitor is a drop-in step:
`npm i @capacitor/core @capacitor/cli && npx cap init`).

## Feature map (matches the original request)

| # | Feature | Where |
|---|---------|-------|
| 1 | Ionic + Angular | whole project (standalone components) |
| 2 | Firebase JS SDK, not AngularFire | `src/app/core/firebase.service.ts` |
| 3 | Login page | `src/app/pages/login` |
| 4 | Always redirect to login without a token | `src/app/guards/auth.guard.ts` |
| 5 | Responsive PC/mobile | Ionic split-pane layout + CSS grid breakpoints |
| 6 | Site menu with logged-in user name | `src/app/components/layout` |
| 7 | Add motorcycle (model/plate/color/price) | `src/app/pages/motorcycles/add-motorcycle.page.ts` |
| 8 | Booking with calendar, editable price, delivery fee, deposit (default 500) | `src/app/pages/booking` |
| 9 | Search available motorcycles by date range | `src/app/pages/search-availability` |
| 10 | Paginated payments list (10/page) + confirm "receive payment" | `src/app/pages/payments` |
| 11 | Motorcycle detail: edit plate/insurance/oil-change, set to repair (excluded from search) with confirm | `src/app/pages/motorcycle-detail` |
| 12 | Fleet status overview (available/rented/repair) | `src/app/pages/status-overview` |
| 13 | Income report by date range | `src/app/pages/reports` |
| 14 | Dashboard summary | `src/app/pages/dashboard` |
| 15 | No subscription-expiry banner | (not implemented, as requested) |
| 16 | Multi-language (th/en) | `@ngx-translate`, `src/assets/i18n/*.json` |
| 17 | Monthly schedule grid per motorcycle | `src/app/pages/schedule` |

## Notes / next steps you may want

- A motorcycle currently set to **repair** is excluded from the "Search
  Availability" results, per requirement 11.
- "Receive payment" always confirms via an alert before marking a booking as
  paid, per requirement 10.
- Saving changes on the motorcycle detail page always confirms via an alert
  first, per requirement 11.
- The reports page sums `totalAmount` for bookings where `paid = true` and
  `paidAt` falls inside the selected date range - exactly the "money marked
  as received" data source described in the request.
- Firestore composite indexes: if Firestore prompts you for a composite index
  the first time you use paginated payments, click the link Firestore prints
  in the browser console - it creates the index for you automatically.
