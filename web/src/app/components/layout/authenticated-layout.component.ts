import { Component, Input, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { AuthService } from '../../services/auth.service';
import { UserService, User } from '../../services/user.service';

@Component({
  selector: 'app-authenticated-layout',
  standalone: true,
  imports: [CommonModule, RouterModule, TranslateModule],
  template: `
    <div class="min-h-screen flex flex-col">
      <header class="sticky top-0 z-50 bg-slate-900 text-white border-b border-slate-800">
        <div class="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <div class="flex items-center gap-3">
            <div class="h-9 w-9 bg-white/10 flex items-center justify-center font-bold border border-white/20">S</div>
            <h1 class="text-lg font-bold tracking-wide">Shatyr</h1>
          </div>
          <nav class="flex items-center gap-1">
            <a routerLink="/dashboard" routerLinkActive="bg-white/15" class="px-3 py-2 text-sm hover:bg-white/10 transition-colors border border-transparent hover:border-white/20">
              {{ 'nav.dashboard' | translate }}
            </a>
            <a routerLink="/projects" routerLinkActive="bg-white/15" class="px-3 py-2 text-sm hover:bg-white/10 transition-colors border border-transparent hover:border-white/20">
              {{ 'nav.projects' | translate }}
            </a>
            <a *ngIf="isOwnerOrAdmin" routerLink="/users" routerLinkActive="bg-white/15" class="px-3 py-2 text-sm hover:bg-white/10 transition-colors border border-transparent hover:border-white/20">
              {{ 'nav.users' | translate }}
            </a>
            <a *ngIf="isAdmin" routerLink="/companies" routerLinkActive="bg-white/15" class="px-3 py-2 text-sm hover:bg-white/10 transition-colors border border-transparent hover:border-white/20">
              {{ 'nav.companies' | translate }}
            </a>

            <div class="mx-2 h-6 w-px bg-white/20"></div>

            <select class="bg-white/5 border border-white/30 px-2 py-1 text-sm" [value]="currentLang" (change)="setLang($any($event.target).value)">
              <option value="ru">RU</option>
              <option value="kk">KK</option>
            </select>

            <div class="mx-2 h-6 w-px bg-white/20"></div>

            <span class="text-sm text-white/90 hidden sm:inline" *ngIf="currentUser">
              {{ currentUser.name }} <span class="text-white/70">({{ currentUser.roles.join(', ') }})</span>
            </span>

            <button (click)="logout()" class="ml-2 bg-white/10 hover:bg-white/15 border border-white/20 px-3 py-2 text-sm transition-colors">
              {{ 'nav.logout' | translate }}
            </button>
          </nav>
        </div>
      </header>
      <main
        class="flex-1 w-full"
        [class.max-w-7xl]="!fullBleed"
        [class.mx-auto]="!fullBleed"
        [class.px-4]="!fullBleed"
        [class.py-6]="!fullBleed">
        <ng-content></ng-content>
      </main>
    </div>
  `,
  styles: [``]
})
export class AuthenticatedLayoutComponent implements OnInit {
  @Input() fullBleed = false;

  isOwnerOrAdmin = false;
  isAdmin = false;
  currentUser: User | null = null;
  currentLang: 'ru' | 'kk' = 'kk';

  constructor(
    private authService: AuthService,
    private userService: UserService,
    private router: Router,
    private translate: TranslateService
  ) {}

  ngOnInit() {
    const saved = (localStorage.getItem('lang') as 'ru' | 'kk' | null);
    this.currentLang = saved ?? 'kk';
    this.translate.setDefaultLang('kk');
    this.translate.use(this.currentLang);

    this.checkAuth();
    this.router.events.subscribe(() => {
      this.checkAuth();
    });
  }

  setLang(lang: 'ru' | 'kk') {
    this.currentLang = lang;
    localStorage.setItem('lang', lang);
    this.translate.use(lang);
  }

  checkAuth() {
    this.isOwnerOrAdmin = this.authService.isOwnerOrAdmin();
    this.isAdmin = this.authService.isAdmin();

    if (this.authService.isAuthenticated()) {
      this.loadCurrentUser();
    } else {
      this.currentUser = null;
    }
  }

  loadCurrentUser() {
    this.userService.getCurrentUser().subscribe({
      next: (user) => {
        this.currentUser = user;
      },
      error: () => {
        this.currentUser = null;
      }
    });
  }

  logout() {
    this.authService.logout();
    this.router.navigate(['/']);
  }
}
