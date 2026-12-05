import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './guards/auth.guard';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () => import('./pages/login/login.page').then((m) => m.LoginPage)
  },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () => import('./components/layout/layout.component').then((m) => m.LayoutComponent),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'dashboard',
        loadComponent: () => import('./pages/dashboard/dashboard.page').then((m) => m.DashboardPage)
      },
      {
        path: 'motorcycles/add',
        loadComponent: () => import('./pages/motorcycles/add-motorcycle.page').then((m) => m.AddMotorcyclePage)
      },
      {
        path: 'motorcycles/:id',
        loadComponent: () => import('./pages/motorcycle-detail/motorcycle-detail.page').then((m) => m.MotorcycleDetailPage)
      },
      {
        path: 'motorcycles',
        loadComponent: () => import('./pages/motorcycles/motorcycles-list.page').then((m) => m.MotorcyclesListPage)
      },
      {
        path: 'booking',
        loadComponent: () => import('./pages/booking/booking.page').then((m) => m.BookingPage)
      },
      {
        path: 'bookings',
        loadComponent: () => import('./pages/bookings/bookings.page').then((m) => m.BookingsPage)
      },
      {
        path: 'search-availability',
        loadComponent: () => import('./pages/search-availability/search-availability.page').then((m) => m.SearchAvailabilityPage)
      },
      {
        path: 'payments',
        loadComponent: () => import('./pages/payments/payments.page').then((m) => m.PaymentsPage)
      },
      {
        path: 'status-overview',
        loadComponent: () => import('./pages/status-overview/status-overview.page').then((m) => m.StatusOverviewPage)
      },
      {
        path: 'reports',
        loadComponent: () => import('./pages/reports/reports.page').then((m) => m.ReportsPage)
      },
      {
        path: 'schedule',
        loadComponent: () => import('./pages/schedule/schedule.page').then((m) => m.SchedulePage)
      }
    ]
  },
  { path: '**', redirectTo: 'dashboard' }
];
