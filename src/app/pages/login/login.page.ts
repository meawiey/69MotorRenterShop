import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import {
  IonContent, IonItem, IonInput, IonButton, IonIcon, IonSpinner, IonText
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { mailOutline, lockClosedOutline, bicycleOutline, languageOutline } from 'ionicons/icons';
import { FirebaseService } from '../../core/firebase.service';
import { LanguageService } from '../../core/language.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    CommonModule, FormsModule, TranslateModule,
    IonContent, IonItem, IonInput, IonButton, IonIcon, IonSpinner, IonText
  ],
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss']
})
export class LoginPage {
  email = '';
  password = '';
  loading = false;
  errorMsg = '';

  constructor(
    private fbSvc: FirebaseService,
    private router: Router,
    public lang: LanguageService
  ) {
    addIcons({ mailOutline, lockClosedOutline, bicycleOutline, languageOutline });
  }

  toggleLang() {
    this.lang.toggle();
  }

  async submit() {
    this.errorMsg = '';
    if (!this.email || !this.password) {
      this.errorMsg = 'COMMON.REQUIRED_FIELDS';
      return;
    }
    this.loading = true;
    try {
      await this.fbSvc.login(this.email, this.password);
      this.router.navigateByUrl('/dashboard');
    } catch (e) {
      this.errorMsg = 'LOGIN.ERROR';
    } finally {
      this.loading = false;
    }
  }
}
