import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslateModule } from '@ngx-translate/core';
import {
  IonItem, IonInput, IonButton, IonIcon, IonToast, IonSelect, IonSelectOption
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { addCircleOutline, saveOutline } from 'ionicons/icons';
import { DataService } from '../../core/data.service';
import { PageHeaderComponent } from '../../components/page-header/page-header.component';

@Component({
  selector: 'app-add-motorcycle',
  standalone: true,
  imports: [
    CommonModule, FormsModule, TranslateModule,
    IonItem, IonInput, IonButton, IonIcon, IonToast, IonSelect, IonSelectOption,
    PageHeaderComponent
  ],
  templateUrl: './add-motorcycle.page.html'
})
export class AddMotorcyclePage {
  model = '';
  plate = '';
  color = '';
  pricePerDay: number | null = null;
  ballRate: number | null = null;
  status: 'available' | 'repair' = 'available';

  saving = false;
  showToast = false;
  toastMsg = '';

  constructor(private data: DataService) {
    addIcons({ addCircleOutline, saveOutline });
  }

  get valid() {
    return this.model.trim() && this.plate.trim() && this.pricePerDay !== null && this.pricePerDay! >= 0;
  }

  async save() {
    if (!this.valid) return;
    this.saving = true;
    try {
      await this.data.addMotorcycle({
        model: this.model.trim(),
        plate: this.plate.trim(),
        color: this.color.trim(),
        pricePerDay: this.pricePerDay || 0,
        ballRate: Number(this.ballRate) || 0,
        status: this.status
      });
      this.toastMsg = 'MOTO.ADDED_OK';
      this.showToast = true;
      this.model = '';
      this.plate = '';
      this.color = '';
      this.pricePerDay = null;
      this.ballRate = null;
      this.status = 'available';
    } finally {
      this.saving = false;
    }
  }
}
