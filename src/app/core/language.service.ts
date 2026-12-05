import { Injectable } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';

@Injectable({ providedIn: 'root' })
export class LanguageService {
  readonly supported = ['th', 'en'];

  constructor(private translate: TranslateService) {
    this.translate.addLangs(this.supported);
    this.translate.setDefaultLang('th');
    const saved = localStorage.getItem('mr_lang');
    const lang = saved && this.supported.includes(saved) ? saved : 'th';
    this.translate.use(lang);
  }

  get current(): string {
    return this.translate.currentLang || 'th';
  }

  use(lang: string) {
    this.translate.use(lang);
    localStorage.setItem('mr_lang', lang);
  }

  toggle() {
    this.use(this.current === 'th' ? 'en' : 'th');
  }
}
