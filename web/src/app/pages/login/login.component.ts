import { Component, OnInit } from '@angular/core';

import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule, RouterModule, TranslateModule],
  template: `
    <div class="min-h-[calc(100vh-64px)] flex items-center justify-center px-4 py-10">
      <div class="card-paper w-full max-w-md p-7">
        <div class="mb-6 flex items-start justify-between">
          <div>
            <h2 class="text-2xl font-semibold text-slate-900">{{ 'auth.loginTitle' | translate }}</h2>
            <p class="text-sm text-slate-600 mt-1">Shatyr</p>
          </div>
          <select
            class="bg-white border border-slate-400 px-3 py-1.5 text-sm text-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-500 focus:border-slate-600 cursor-pointer"
            [value]="currentLang"
            (change)="setLang($any($event.target).value)">
            <option value="ru">RU</option>
            <option value="kk">KK</option>
          </select>
        </div>
        <form [formGroup]="loginForm" (ngSubmit)="onSubmit()">
          <div class="mb-4">
            <label for="login" class="label">{{ 'auth.loginLabel' | translate }}</label>
            <input
              type="text"
              id="login"
              formControlName="login"
              class="input"
              [class.border-rose-300]="loginForm.get('login')?.invalid && loginForm.get('login')?.touched">
            @if (loginForm.get('login')?.invalid && loginForm.get('login')?.touched) {
              <div class="mt-1 text-xs text-rose-700">
                {{ 'auth.loginLabel' | translate }} *
              </div>
            }
          </div>
    
          <div class="mb-4">
            <label for="password" class="label">{{ 'auth.passwordLabel' | translate }}</label>
            <input
              type="password"
              id="password"
              formControlName="password"
              class="input"
              [class.border-rose-300]="loginForm.get('password')?.invalid && loginForm.get('password')?.touched">
            @if (loginForm.get('password')?.invalid && loginForm.get('password')?.touched) {
              <div class="mt-1 text-xs text-rose-700">
                {{ 'auth.passwordLabel' | translate }} *
              </div>
            }
          </div>
    
          @if (errorMessage) {
            <div class="mb-4 border border-rose-400 bg-rose-100 px-3 py-2 text-sm text-rose-900">
              {{ errorMessage }}
            </div>
          }
    
          <button type="submit" [disabled]="loginForm.invalid || loading" class="btn-primary w-full">
            {{ loading ? ('auth.loggingIn' | translate) : ('auth.loginBtn' | translate) }}
          </button>
        </form>
    
        <p class="mt-6 text-xs text-slate-600">
          {{ 'auth.noAccount' | translate }}
        </p>
      </div>
    </div>
    `,
  styles: [``]
})
export class LoginComponent implements OnInit {
  loginForm: FormGroup;
  loading = false;
  errorMessage = '';
  currentLang: 'ru' | 'kk' = 'kk';

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router,
    private translate: TranslateService
  ) {
    this.loginForm = this.fb.group({
      login: ['', [Validators.required]],
      password: ['', [Validators.required]]
    });
  }

  ngOnInit() {
    const saved = (localStorage.getItem('lang') as 'ru' | 'kk' | null);
    this.currentLang = saved ?? 'kk';
    this.translate.setDefaultLang('kk');
    this.translate.use(this.currentLang);
  }

  setLang(lang: 'ru' | 'kk') {
    this.currentLang = lang;
    localStorage.setItem('lang', lang);
    this.translate.use(lang);
  }

  onSubmit() {
    // Mark all fields as touched to trigger validation
    this.loginForm.markAllAsTouched();
    
    if (this.loginForm.valid) {
      this.loading = true;
      this.errorMessage = '';
      
      this.authService.login(this.loginForm.value).subscribe({
        next: () => {
          this.loading = false;
          this.router.navigate(['/dashboard']);
        },
        error: (error) => {
          this.errorMessage = error.error?.message || 'Login failed. Please try again.';
          this.loading = false;
        }
      });
    }
  }
}
