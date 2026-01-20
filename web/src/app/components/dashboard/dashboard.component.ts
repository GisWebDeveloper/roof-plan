import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { UserService, User } from '../../services/user.service';
import { AuthService } from '../../services/auth.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { AuthenticatedLayoutComponent } from '../layout/authenticated-layout.component';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule, TranslateModule, AuthenticatedLayoutComponent],
  template: `
    <app-authenticated-layout>
      <div class="dashboard-container">
      <div class="dashboard-card">
        <h2>{{ 'dashboard.title' | translate }}</h2>
        
        <div *ngIf="loading" class="loading">{{ 'common.loading' | translate }}</div>
        
        <div *ngIf="!loading && user" class="user-info">
          <div class="info-section">
            <h3>{{ 'dashboard.personalInfo' | translate }}</h3>
            <div class="info-row">
              <span class="label">{{ 'common.name' | translate }}:</span>
              <span class="value">{{ user.name }}</span>
            </div>
            <div class="info-row">
              <span class="label">{{ 'common.email' | translate }}:</span>
              <span class="value">{{ user.email }}</span>
            </div>
            <div class="info-row">
              <span class="label">{{ 'common.phone' | translate }}:</span>
              <span class="value">{{ user.phone }}</span>
            </div>
            <div class="info-row">
              <span class="label">{{ 'common.company' | translate }}:</span>
              <span class="value">{{ user.companyName }}</span>
            </div>
            <div class="info-row">
              <span class="label">{{ 'common.roles' | translate }}:</span>
              <span class="value">
                <span *ngFor="let role of user.roles" class="role-badge" [class]="'role-' + role.toLowerCase()">
                  {{ role }}
                </span>
              </span>
            </div>
            <div class="info-row">
              <span class="label">{{ 'common.status' | translate }}:</span>
              <span class="value" [class]="user.blocked ? 'status-blocked' : 'status-active'">
                {{ user.blocked ? ('common.blocked' | translate) : ('common.active' | translate) }}
              </span>
            </div>
          </div>

          <div class="actions-section">
            <button class="btn btn-primary" (click)="editProfile()">{{ 'dashboard.editProfile' | translate }}</button>
            <button class="btn btn-secondary" (click)="changePassword()">{{ 'dashboard.changePassword' | translate }}</button>
          </div>
        </div>

        <div *ngIf="errorMessage" class="error-message">{{ errorMessage }}</div>

        <div *ngIf="!loading && user" class="quick-actions">
          <h3>{{ 'dashboard.quickActions' | translate }}</h3>
          <div class="actions-grid">
            <button 
              *ngIf="authService.isOwnerOrAdmin()"
              class="action-card"
              (click)="goToUsers()">
              <span class="action-icon">👥</span>
              <span class="action-text">{{ 'dashboard.manageUsers' | translate }}</span>
            </button>
            <button 
              *ngIf="authService.isAdmin()"
              class="action-card"
              (click)="goToCompanies()">
              <span class="action-icon">🏢</span>
              <span class="action-text">{{ 'dashboard.manageCompanies' | translate }}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
    </app-authenticated-layout>
  `,
  styles: [`
    .dashboard-container {
      padding: 2rem;
      max-width: 1000px;
      margin: 0 auto;
    }
    .dashboard-card {
      background: white;
      padding: 2rem;
      border: 1px solid #94a3b8;
      box-shadow: 0 2px 10px rgba(0,0,0,0.15);
    }
    .dashboard-card h2 {
      margin-bottom: 2rem;
      color: #2c3e50;
    }
    .loading {
      text-align: center;
      padding: 2rem;
      color: #555;
    }
    .user-info {
      margin-bottom: 2rem;
    }
    .info-section {
      margin-bottom: 1.5rem;
    }
    .info-section h3 {
      color: #2c3e50;
      margin-bottom: 1rem;
      font-size: 1.2rem;
    }
    .info-row {
      display: flex;
      padding: 0.75rem 0;
      border-bottom: 1px solid #eee;
    }
    .info-row:last-child {
      border-bottom: none;
    }
    .label {
      font-weight: 500;
      color: #555;
      width: 150px;
    }
    .value {
      color: #2c3e50;
      flex: 1;
    }
    .role-badge {
      display: inline-block;
      padding: 0.25rem 0.5rem;
      font-size: 0.75rem;
      margin-right: 0.25rem;
      font-weight: 500;
      border: 1px solid;
    }
    .role-user {
      background-color: #3498db;
      color: white;
    }
    .role-owner {
      background-color: #f39c12;
      color: white;
    }
    .role-admin {
      background-color: #e74c3c;
      color: white;
    }
    .status-active {
      color: #27ae60;
      font-weight: 500;
    }
    .status-blocked {
      color: #e74c3c;
      font-weight: 500;
    }
    .actions-section {
      display: flex;
      gap: 1rem;
      margin-top: 1.5rem;
    }
    .quick-actions {
      margin-top: 2rem;
      padding-top: 2rem;
      border-top: 2px solid #cbd5e1;
    }
    .quick-actions h3 {
      color: #1e293b;
      margin-bottom: 1rem;
      font-weight: 600;
    }
    .actions-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 1rem;
    }
    .action-card {
      background: #f8f9fa;
      border: 2px solid #94a3b8;
      padding: 1.5rem;
      cursor: pointer;
      transition: all 0.2s;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.5rem;
    }
    .action-card:hover {
      background: #e2e8f0;
      border-color: #475569;
    }
    .action-icon {
      font-size: 2rem;
    }
    .action-text {
      font-weight: 500;
      color: #2c3e50;
    }
    .error-message {
      background-color: #fee;
      color: #991b1b;
      padding: 1rem;
      border: 1px solid #dc2626;
      margin-top: 1rem;
    }
    .btn {
      padding: 0.75rem 1.5rem;
      border: 1px solid;
      font-size: 1rem;
      cursor: pointer;
      transition: background-color 0.2s;
    }
    .btn-primary {
      background-color: #3498db;
      color: white;
    }
    .btn-primary:hover {
      background-color: #2980b9;
    }
    .btn-secondary {
      background-color: #95a5a6;
      color: white;
    }
    .btn-secondary:hover {
      background-color: #7f8c8d;
    }
  `]
})
export class DashboardComponent implements OnInit {
  user: User | null = null;
  loading = true;
  errorMessage = '';

  constructor(
    private userService: UserService,
    public authService: AuthService,
    private router: Router,
    private translate: TranslateService
  ) {}

  ngOnInit() {
    if (!this.authService.isAuthenticated()) {
      this.router.navigate(['/login']);
      return;
    }

    this.loadUser();
  }

  loadUser() {
    this.userService.getCurrentUser().subscribe({
      next: (user) => {
        this.user = user;
        this.loading = false;
      },
      error: (error) => {
        this.errorMessage = this.translate.instant('errors.failedLoadUser');
        this.loading = false;
        if (error.status === 401) {
          this.authService.logout();
          this.router.navigate(['/login']);
        }
      }
    });
  }

  editProfile() {
    this.router.navigate(['/profile/edit']);
  }

  changePassword() {
    this.router.navigate(['/profile/password']);
  }

  goToUsers() {
    this.router.navigate(['/users']);
  }

  goToCompanies() {
    this.router.navigate(['/companies']);
  }
}
