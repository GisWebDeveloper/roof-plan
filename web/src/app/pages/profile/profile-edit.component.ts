import { Component, OnInit, inject } from '@angular/core';

import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { UserService, User, UpdateUserRequest } from '../../services/user.service';
import { AuthService } from '../../services/auth.service';
import { UserStore } from '../../services/user.store';
import { TranslateModule, TranslateService } from '@ngx-translate/core';

@Component({
  selector: 'app-profile-edit',
  standalone: true,
  imports: [ReactiveFormsModule, RouterModule, TranslateModule],
  template: `
    <div class="edit-container">
      <div class="edit-card">
        <h2>{{ 'profile.editTitle' | translate }}</h2>
    
        @if (loading) {
          <div class="loading">{{ 'common.loading' | translate }}</div>
        }
        @if (errorMessage) {
          <div class="error-message">{{ errorMessage }}</div>
        }
    
        @if (!loading && editForm) {
          <form [formGroup]="editForm" (ngSubmit)="onSubmit()">
            <div class="form-group">
              <label for="name">{{ 'common.name' | translate }} *</label>
              <input
                type="text"
                id="name"
                formControlName="name"
                class="form-control"
                [class.error]="editForm.get('name')?.invalid && editForm.get('name')?.touched">
              @if (editForm.get('name')?.invalid && editForm.get('name')?.touched) {
                <div class="error-message">
                  {{ 'common.name' | translate }} *
                </div>
              }
            </div>
            <div class="form-actions">
              <button type="submit" [disabled]="editForm.invalid || saving" class="btn btn-primary">
                {{ saving ? ('profile.changing' | translate) : ('common.save' | translate) }}
              </button>
              <button type="button" (click)="cancel()" class="btn btn-secondary">{{ 'common.cancel' | translate }}</button>
            </div>
          </form>
        }
      </div>
    </div>
    `,
  styles: [`
    .edit-container {
      padding: 2rem;
      max-width: 600px;
      margin: 0 auto;
    }
    .edit-card {
      background: white;
      padding: 2rem;
      border: 1px solid #94a3b8;
      box-shadow: 0 2px 10px rgba(0,0,0,0.15);
    }
    .edit-card h2 {
      margin-bottom: 1.5rem;
      color: #2c3e50;
    }
    .form-group {
      margin-bottom: 1rem;
    }
    .form-group label {
      display: block;
      margin-bottom: 0.5rem;
      color: #555;
      font-weight: 500;
    }
    .form-control {
      width: 100%;
      padding: 0.75rem;
      border: 1px solid #94a3b8;
      font-size: 1rem;
    }
    .form-control.error {
      border-color: #e74c3c;
    }
    .error-message {
      color: #e74c3c;
      font-size: 0.875rem;
      margin-top: 0.25rem;
    }
    .loading {
      text-align: center;
      padding: 2rem;
      color: #555;
    }
    .form-actions {
      display: flex;
      gap: 1rem;
      margin-top: 1.5rem;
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
    .btn-primary:hover:not(:disabled) {
      background-color: #2980b9;
    }
    .btn-secondary {
      background-color: #95a5a6;
      color: white;
    }
    .btn-secondary:hover {
      background-color: #7f8c8d;
    }
    .btn:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }
  `]
})
export class ProfileEditComponent implements OnInit {
  editForm!: FormGroup;
  user: User | null = null;
  loading = true;
  saving = false;
  errorMessage = '';

  private readonly fb = inject(FormBuilder);
  private readonly userService = inject(UserService);
  private readonly userStore = inject(UserStore);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly translate = inject(TranslateService);

  ngOnInit() {
    this.loadUser();
  }

  loadUser() {
    this.loading = true;
    const user = this.userStore.currentUser();
    if (user) {
      this.user = user;
      this.initForm();
      this.loading = false;
    } else {
      this.errorMessage = this.translate.instant('errors.failedLoadUser');
      this.loading = false;
    }
  }

  initForm() {
    if (!this.user) return;

    this.editForm = this.fb.group({
      name: [this.user.name, [Validators.required]]
    });
  }

  onSubmit() {
    if (this.editForm.valid) {
      this.saving = true;
      this.errorMessage = '';

      const request: UpdateUserRequest = {
        name: this.editForm.value.name
      };

      this.userService.updateOwnProfile(request).subscribe({
        next: () => {
          this.router.navigate(['/dashboard']);
        },
        error: (error) => {
          this.errorMessage = error.error?.message || this.translate.instant('errors.failedUpdateProfile');
          this.saving = false;
        }
      });
    }
  }

  cancel() {
    this.router.navigate(['/dashboard']);
  }
}
