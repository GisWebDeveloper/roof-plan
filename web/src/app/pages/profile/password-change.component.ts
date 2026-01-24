import { Component, OnInit, inject } from '@angular/core';

import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { UserService, UpdateUserRequest } from '../../services/user.service';
import { AuthService } from '../../services/auth.service';
import { UserStore } from '../../services/user.store';
import { TranslateModule, TranslateService } from '@ngx-translate/core';

@Component({
  selector: 'app-password-change',
  standalone: true,
  imports: [ReactiveFormsModule, RouterModule, TranslateModule],
  template: `
    <div class="edit-container">
      <div class="edit-card">
        <h2>{{ 'profile.changePasswordTitle' | translate }}</h2>
    
        @if (errorMessage) {
          <div class="error-message">{{ errorMessage }}</div>
        }
    
        <form [formGroup]="passwordForm" (ngSubmit)="onSubmit()">
          <div class="form-group">
            <label for="password">{{ 'profile.newPassword' | translate }} *</label>
            <input
              type="password"
              id="password"
              formControlName="password"
              class="form-control"
              [class.error]="passwordForm.get('password')?.invalid && passwordForm.get('password')?.touched">
            @if (passwordForm.get('password')?.invalid && passwordForm.get('password')?.touched) {
              <div class="error-message">
                {{ 'profile.newPassword' | translate }} *
              </div>
            }
          </div>
    
          <div class="form-group">
            <label for="confirmPassword">{{ 'profile.confirmPassword' | translate }} *</label>
            <input
              type="password"
              id="confirmPassword"
              formControlName="confirmPassword"
              class="form-control"
              [class.error]="passwordForm.get('confirmPassword')?.invalid && passwordForm.get('confirmPassword')?.touched">
            @if (passwordForm.get('confirmPassword')?.invalid && passwordForm.get('confirmPassword')?.touched) {
              <div class="error-message">
                {{ 'profile.confirmPassword' | translate }} *
              </div>
            }
            @if (passwordForm.hasError('passwordMismatch') && passwordForm.get('confirmPassword')?.touched) {
              <div class="error-message">
                {{ 'profile.confirmPassword' | translate }} *
              </div>
            }
          </div>
    
          <div class="form-actions">
            <button type="submit" [disabled]="passwordForm.invalid || saving" class="btn btn-primary">
              {{ saving ? ('profile.changing' | translate) : ('profile.changePasswordTitle' | translate) }}
            </button>
            <button type="button" (click)="cancel()" class="btn btn-secondary">{{ 'common.cancel' | translate }}</button>
          </div>
        </form>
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
      box-shadow: 0 2px 10px rgba(0,0,0,0.1);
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
export class PasswordChangeComponent implements OnInit {
  passwordForm!: FormGroup;
  saving = false;
  errorMessage = '';

  private readonly fb = inject(FormBuilder);
  private readonly userService = inject(UserService);
  private readonly userStore = inject(UserStore);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly translate = inject(TranslateService);

  ngOnInit() {
    this.passwordForm = this.fb.group({
      password: ['', [Validators.required]],
      confirmPassword: ['', [Validators.required]]
    }, { validators: this.passwordMatchValidator });
  }

  passwordMatchValidator(form: FormGroup) {
    const password = form.get('password');
    const confirmPassword = form.get('confirmPassword');
    
    if (password && confirmPassword && password.value !== confirmPassword.value) {
      return { passwordMismatch: true };
    }
    return null;
  }

  onSubmit() {
    if (this.passwordForm.valid) {
      this.saving = true;
      this.errorMessage = '';

      const request: UpdateUserRequest = {
        name: '', // Name is required but we only update password
        password: this.passwordForm.value.password
      };

      // Get current user name from store
      const user = this.userStore.currentUser();
      if (user) {
        request.name = user.name;
        this.userService.updateOwnProfile(request).subscribe({
            next: () => {
              this.router.navigate(['/dashboard']);
            },
            error: (error) => {
              this.errorMessage = error.error?.message || this.translate.instant('errors.failedChangePassword');
              this.saving = false;
            }
          });
      } else {
        this.errorMessage = this.translate.instant('errors.failedLoadUser');
        this.saving = false;
      }
    }
  }

  cancel() {
    this.router.navigate(['/dashboard']);
  }
}
