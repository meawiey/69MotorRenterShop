import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { IonIcon } from '@ionic/angular/standalone';

@Component({
  selector: 'app-page-header',
  standalone: true,
  imports: [CommonModule, IonIcon],
  template: `
    <div class="page-header-card" [style.background]="gradient">
      <ion-icon [name]="icon"></ion-icon>
      <div>
        <h1>{{ title }}</h1>
        <p *ngIf="subtitle">{{ subtitle }}</p>
      </div>
    </div>
  `
})
export class PageHeaderComponent {
  @Input() icon = 'stats-chart-outline';
  @Input() title = '';
  @Input() subtitle = '';
  @Input() gradient = 'linear-gradient(135deg, #ec4899, #f97316)';
}
