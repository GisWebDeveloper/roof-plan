import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { UserService, User, UpdateUserByAdminRequest } from '../../services/user.service';
import { UserStore } from '../../services/user.store';
import { Role, RoleService } from '../../services/role.service';
import { LoaderService } from '../../services/loader.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';

@Component({
  selector: 'app-user-edit',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule, TranslateModule],
  template: `
    <div class="edit-container">
      <div class="edit-card">
        <h2>{{ 'users.editTitle' | translate }}</h2>
    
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
            <div class="form-group">
              <label for="email">{{ 'common.email' | translate }} *</label>
              <input
                type="email"
                id="email"
                formControlName="email"
                class="form-control"
                [class.error]="editForm.get('email')?.invalid && editForm.get('email')?.touched">
              @if (editForm.get('email')?.invalid && editForm.get('email')?.touched) {
                <div class="error-message">
                  {{ 'common.email' | translate }} *
                </div>
              }
            </div>
            <div class="form-group">
              <label for="phone">{{ 'common.phone' | translate }} *</label>
              <input
                type="text"
                id="phone"
                formControlName="phone"
                class="form-control"
                [class.error]="editForm.get('phone')?.invalid && editForm.get('phone')?.touched">
              @if (editForm.get('phone')?.invalid && editForm.get('phone')?.touched) {
                <div class="error-message">
                  {{ 'common.phone' | translate }} *
                </div>
              }
            </div>
            <div class="form-group">
              <label for="password">{{ 'profile.newPassword' | translate }} ({{ 'common.cancel' | translate | lowercase }})</label>
              <input
                type="password"
                id="password"
                formControlName="password"
                class="form-control">
            </div>
            @if (canBlockUnblock()) {
              <div class="form-group">
                <label>
                  <input
                    type="checkbox"
                    formControlName="blocked"
                    class="checkbox">
                  {{ 'common.blocked' | translate }}
                </label>
              </div>
            }
            @if (userStore.isAdmin()) {
              <div class="form-group">
                <label>{{ 'common.roles' | translate }}</label>
                @for (role of availableRoles; track role) {
                  <div class="checkbox-group">
                    <label>
                      <input
                        type="checkbox"
                        [value]="role.id"
                        (change)="onRoleChange($event, role.id)"
                        [checked]="isRoleSelected(role.id)">
                      {{ role.name }}
                    </label>
                  </div>
                }
              </div>
            }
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
      border-radius: 8px;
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
    .checkbox {
      margin-right: 0.5rem;
    }
    .checkbox-group {
      margin-bottom: 0.5rem;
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
export class UserEditComponent implements OnInit {
  editForm!: FormGroup;
  user: User | null = null;
  currentUser: User | null = null;
  loading = true;
  saving = false;
  errorMessage = '';
  selectedRoleIds: number[] = [];
  availableRoles: Role[] = [];

  private readonly fb = inject(FormBuilder);
  private readonly userService = inject(UserService);
  readonly userStore = inject(UserStore);
  private readonly roleService = inject(RoleService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly translate = inject(TranslateService);
  private readonly loader = inject(LoaderService);

  ngOnInit() {
    if (!this.userStore.isOwnerOrAdmin()) {
      this.router.navigate(['/dashboard']);
      return;
    }

    this.availableRoles = this.roleService.getRoles();

    const user = this.userStore.currentUser();
    if (user) {
      this.currentUser = user;
    }
    
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.loadUser(+id);
    }
  }

  loadUser(id: number) {
    this.loading = true;
    this.loader.show();
    this.userService.getUserById(id).subscribe({
      next: (user) => {
        if (this.currentUser && this.currentUser.id === user.id) {
          this.errorMessage = this.translate.instant('users.cannotEditSelf');
          this.loading = false;
          this.loader.hide();
          setTimeout(() => this.router.navigate(['/users']), 2000);
          return;
        }
        this.user = user;
        this.selectedRoleIds = [];
        this.initForm();
        this.loading = false;
        this.loader.hide();
      },
      error: () => {
        this.errorMessage = this.translate.instant('errors.failedLoadUser');
        this.loading = false;
        this.loader.hide();
      }
    });
  }

  initForm() {
    if (!this.user) return;

    this.editForm = this.fb.group({
      name: [this.user.name, [Validators.required]],
      email: [this.user.email, [Validators.required, Validators.email]],
      phone: [this.user.phone, [Validators.required]],
      password: [''],
      blocked: [this.user.blocked || false]
    });
  }

  onRoleChange(event: any, roleId: number) {
    if (event.target.checked) {
      this.selectedRoleIds.push(roleId);
    } else {
      this.selectedRoleIds = this.selectedRoleIds.filter(id => id !== roleId);
    }
  }

  isRoleSelected(roleId: number): boolean {
    return this.selectedRoleIds.includes(roleId);
  }

  onSubmit() {
    if (this.editForm.valid && this.user) {
      this.saving = true;
      this.errorMessage = '';

      const formValue = this.editForm.value;
      const request: UpdateUserByAdminRequest = {
        name: formValue.name,
        email: formValue.email,
        phone: formValue.phone,
        password: formValue.password || undefined,
        blocked: formValue.blocked,
        roleIds: this.userStore.isAdmin() ? this.selectedRoleIds : undefined
      };

      this.userService.updateUser(this.user.id, request).subscribe({
        next: () => {
          this.router.navigate(['/users']);
        },
        error: (error) => {
          this.errorMessage = error.error?.message || this.translate.instant('errors.failedUpdateUser');
          this.saving = false;
        }
      });
    }
  }

  cancel() {
    this.router.navigate(['/users']);
  }

  canBlockUnblock(): boolean {
    return this.userStore.isOwnerOrAdmin();
  }
}
