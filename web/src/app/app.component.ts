import { Component, OnInit, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import { LoaderOverlayComponent } from './components/loader/loader-overlay.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, LoaderOverlayComponent],
  template: `
    <router-outlet></router-outlet>
    <app-loader-overlay />
  `,
  styles: [``]
})
export class AppComponent implements OnInit {
  private readonly translate = inject(TranslateService);
  currentLang: 'ru' | 'kk' = 'kk';

  ngOnInit() {
    const saved = (localStorage.getItem('lang') as 'ru' | 'kk' | null);
    this.currentLang = saved ?? 'kk';
    this.translate.setDefaultLang('kk');
    this.translate.use(this.currentLang);
  }
}
