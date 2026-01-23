import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { UserService, User } from '../../services/user.service';
import { AuthService } from '../../services/auth.service';
import { UserStore } from '../../services/user.store';
import { TranslateModule, TranslateService } from '@ngx-translate/core';

@Component({
  selector: 'app-user-view',
  standalone: true,
  imports: [CommonModule, RouterModule, TranslateModule],
  template: `
    <div class="view-container">
      <div class="view-card">
        <div class="header-section">
          <h2>{{ 'users.detailsTitle' | translate }}</h2>
          <div class="actions" *ngIf="canEdit()">
            <button class="btn btn-primary" (click)="editUser()">{{ 'common.edit' | translate }}</button>
          </div>
        </div>

        <div *ngIf="loading" class="loading">{{ 'common.loading' | translate }}</div>
        <div *ngIf="errorMessage" class="error-message">{{ errorMessage }}</div>

        <div *ngIf="!loading && user" class="user-details">
          <div class="detail-row">
            <span class="label">{{ 'common.id' | translate }}:</span>
            <span class="value">{{ user.id }}</span>
          </div>
          <div class="detail-row">
            <span class="label">{{ 'common.name' | translate }}:</span>
            <span class="value">{{ user.name }}</span>
          </div>
          <div class="detail-row">
            <span class="label">{{ 'common.email' | translate }}:</span>
            <span class="value">{{ user.email }}</span>
          </div>
          <div class="detail-row">
            <span class="label">{{ 'common.phone' | translate }}:</span>
            <span class="value">{{ user.phone }}</span>
          </div>
          <div class="detail-row">
            <span class="label">{{ 'common.company' | translate }}:</span>
            <span class="value">{{ user.companyName }}</span>
          </div>
          <div class="detail-row">
            <span class="label">{{ 'common.roles' | translate }}:</span>
            <span class="value">
              <span *ngFor="let role of user.roles" class="role-badge" [class]="'role-' + role.toLowerCase()">
                {{ role }}
              </span>
            </span>
          </div>
          <div class="detail-row">
            <span class="label">{{ 'common.status' | translate }}:</span>
            <span class="value" [class]="user.blocked ? 'status-blocked' : 'status-active'">
              {{ user.blocked ? ('common.blocked' | translate) : ('common.active' | translate) }}
            </span>
          </div>
        </div>

        <div class="back-section">
          <button class="btn btn-secondary" (click)="goBack()">{{ 'users.backToUsers' | translate }}</button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .view-container {
      padding: 2rem;
      max-width: 800px;
      margin: 0 auto;
    }
    .view-card {
      background: white;
      padding: 2rem;
      border: 1px solid #94a3b8;
      box-shadow: 0 2px 10px rgba(0,0,0,0.15);
    }
    .header-section {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 2rem;
    }
    .header-section h2 {
      color: #2c3e50;
      margin: 0;
    }
    .loading {
      text-align: center;
      padding: 2rem;
      color: #555;
    }
    .error-message {
      background-color: #fee;
      color: #991b1b;
      padding: 1rem;
      border: 1px solid #dc2626;
      margin-bottom: 1rem;
    }
    .user-details {
      margin-bottom: 2rem;
    }
    .detail-row {
      display: flex;
      padding: 1rem;
      border-bottom: 1px solid #eee;
    }
    .detail-row:last-child {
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
      border-radius: 4px;
      font-size: 0.75rem;
      margin-right: 0.25rem;
      font-weight: 500;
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
    .back-section {
      margin-top: 2rem;
    }
    .btn {
      padding: 0.75rem 1.5rem;
      border: none;
      border-radius: 4px;
      font-size: 1rem;
      cursor: pointer;
      transition: background-color 0.3s;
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
export class UserViewComponent implements OnInit {
  user: User | null = null;
  loading = true;
  errorMessage = '';

  private readonly userService = inject(UserService);
  private readonly userStore = inject(UserStore);
  private readonly authService = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly translate = inject(TranslateService);

  ngOnInit() {
    if (!this.userStore.isOwnerOrAdmin()) {
      this.router.navigate(['/dashboard']);
      return;
    }

    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.loadUser(+id);
    }
  }

  loadUser(id: number) {
    this.loading = true;
    this.userService.getUserById(id).subscribe({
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

  editUser() {
    if (this.user) {
      this.router.navigate(['/users', this.user.id, 'edit']);
    }
  }

  goBack() {
    this.router.navigate(['/users']);
  }

  canEdit(): boolean {
    return this.userStore.isOwnerOrAdmin();
  }
}
