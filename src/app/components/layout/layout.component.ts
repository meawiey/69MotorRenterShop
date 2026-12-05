import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import {
  IonSplitPane, IonMenu, IonContent, IonList, IonItem, IonIcon, IonLabel,
  IonMenuToggle, IonHeader, IonToolbar, IonButtons, IonMenuButton, IonTitle,
  IonButton, IonRouterOutlet, IonAvatar, IonBadge
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  gridOutline, addCircleOutline, calendarOutline, searchOutline, cashOutline,
  bicycleOutline, statsChartOutline, listOutline, logOutOutline, languageOutline,
  timeOutline, receiptOutline
} from 'ionicons/icons';
import { FirebaseService } from '../../core/firebase.service';
import { LanguageService } from '../../core/language.service';

@Component({
  selector: 'app-layout',
  standalone: true,
  imports: [
    CommonModule, RouterLink, RouterLinkActive, RouterOutlet, TranslateModule,
    IonSplitPane, IonMenu, IonContent, IonList, IonItem, IonIcon, IonLabel,
    IonMenuToggle, IonHeader, IonToolbar, IonButtons, IonMenuButton, IonTitle,
    IonButton, IonRouterOutlet, IonAvatar, IonBadge
  ],
  templateUrl: './layout.component.html',
  styleUrls: ['./layout.component.scss']
})
export class LayoutComponent implements OnInit {
  userEmail = '';
  userInitial = 'U';

  menuItems = [
    { path: '/dashboard', icon: 'grid-outline', label: 'MENU.DASHBOARD' },
    { path: '/booking', icon: 'calendar-outline', label: 'MENU.BOOKING' },
    { path: '/bookings', icon: 'receipt-outline', label: 'MENU.BOOKINGS' },
    { path: '/search-availability', icon: 'search-outline', label: 'MENU.SEARCH_AVAILABLE' },
    { path: '/payments', icon: 'cash-outline', label: 'MENU.PAYMENTS' },
    { path: '/motorcycles', icon: 'bicycle-outline', label: 'MENU.MOTORCYCLES' },
    { path: '/status-overview', icon: 'list-outline', label: 'MENU.STATUS_OVERVIEW' },
    { path: '/motorcycles/add', icon: 'add-circle-outline', label: 'MENU.ADD_MOTORCYCLE' },
    { path: '/reports', icon: 'stats-chart-outline', label: 'MENU.REPORTS' },
    { path: '/schedule', icon: 'time-outline', label: 'MENU.SCHEDULE' }
  ];

  constructor(
    public fbSvc: FirebaseService,
    public lang: LanguageService,
    private router: Router
  ) {
    addIcons({
      gridOutline, addCircleOutline, calendarOutline, searchOutline, cashOutline,
      bicycleOutline, statsChartOutline, listOutline, logOutOutline, languageOutline,
      timeOutline, receiptOutline
    });
  }

  ngOnInit() {
    const user = this.fbSvc.currentUser;
    this.userEmail = user?.email || user?.displayName || '';
    this.userInitial = (this.userEmail || 'U').charAt(0).toUpperCase();
  }

  toggleLang() {
    this.lang.toggle();
  }

  async logout() {
    await this.fbSvc.logout();
    this.router.navigateByUrl('/login');
  }
}
