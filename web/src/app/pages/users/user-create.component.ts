import { Component, OnInit, inject } from '@angular/core';

import { FormBuilder, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { AuthService } from '../../services/auth.service';
import { UserStore } from '../../services/user.store';
import { Company, CompanyService } from '../../services/company.service';
import { CreateUserAdminRequest, UserService } from '../../services/user.service';
import { Role, RoleService } from '../../services/role.service';
import { LoaderService } from '../../services/loader.service';

@Component({
  selector: 'app-user-create',
  standalone: true,
  imports: [ReactiveFormsModule, RouterModule, TranslateModule],
  template: `
    <div class="min-h-[calc(100vh-64px)] flex items-center justify-center px-4 py-10">
      <div class="card-paper w-full max-w-lg p-8">
        <h2 class="text-2xl font-semibold text-slate-900 mb-6">{{ 'users.createTitle' | translate }}</h2>
    
        @if (errorMessage) {
          <div class="mb-4 border border-rose-400 bg-rose-100 px-4 py-3 text-sm text-rose-900">
            {{ errorMessage }}
          </div>
        }
    
        @if (!loading && form) {
          <form [formGroup]="form" (ngSubmit)="onSubmit()" class="space-y-5">
            <div>
              <label for="name" class="label">{{ 'common.name' | translate }} *</label>
              <input
                id="name"
                type="text"
                class="input"
                formControlName="name"
                [class.border-rose-300]="form.get('name')?.invalid && form.get('name')?.touched">
              @if (form.get('name')?.invalid && form.get('name')?.touched) {
                <div class="mt-1 text-xs text-rose-700">
                  {{ 'common.name' | translate }} {{ 'common.required' | translate }}
                </div>
              }
            </div>
            <div>
              <label for="email" class="label">{{ 'common.email' | translate }} *</label>
              <input
                id="email"
                type="email"
                class="input"
                formControlName="email"
                [class.border-rose-300]="form.get('email')?.invalid && form.get('email')?.touched">
              @if (form.get('email')?.invalid && form.get('email')?.touched) {
                <div class="mt-1 text-xs text-rose-700">
                  {{ form.get('email')?.errors?.['email'] ? ('common.invalidEmail' | translate) : (('common.email' | translate) + ' ' + ('common.required' | translate)) }}
                </div>
              }
            </div>
            <div>
              <label for="phone" class="label">{{ 'common.phone' | translate }} *</label>
              <input
                id="phone"
                type="text"
                class="input"
                formControlName="phone"
                [class.border-rose-300]="form.get('phone')?.invalid && form.get('phone')?.touched">
              @if (form.get('phone')?.invalid && form.get('phone')?.touched) {
                <div class="mt-1 text-xs text-rose-700">
                  {{ 'common.phone' | translate }} {{ 'common.required' | translate }}
                </div>
              }
            </div>
            <div>
              <label for="password" class="label">{{ 'profile.newPassword' | translate }} *</label>
              <input
                id="password"
                type="password"
                class="input"
                formControlName="password"
                [class.border-rose-300]="form.get('password')?.invalid && form.get('password')?.touched">
              @if (form.get('password')?.invalid && form.get('password')?.touched) {
                <div class="mt-1 text-xs text-rose-700">
                  {{ 'profile.newPassword' | translate }} {{ 'common.required' | translate }}
                </div>
              }
            </div>
            <div class="border-t border-slate-200 pt-5">
              <div class="mb-4">
                <label class="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    class="w-4 h-4 text-blue-600 border-slate-400 focus:ring-1 focus:ring-blue-500"
                    [formControl]="createNewCompanyControl"
                    (change)="onCompanyModeChange()">
                  <span class="text-sm font-semibold text-slate-800">{{ 'users.createNewCompany' | translate }}</span>
                </label>
              </div>
              @if (!createNewCompanyControl.value) {
                <div class="space-y-5">
                  <div>
                    <label for="companyId" class="label">{{ 'common.company' | translate }} *</label>
                    <select
                      id="companyId"
                      class="input"
                      formControlName="companyId"
                      [class.border-rose-300]="form.get('companyId')?.invalid && form.get('companyId')?.touched">
                      <option [ngValue]="null" disabled>{{ 'users.filters.searchCompany' | translate }}</option>
                      @for (c of companies; track c) {
                        <option [ngValue]="c.id">{{ c.name }}</option>
                      }
                    </select>
                    @if (form.get('companyId')?.invalid && form.get('companyId')?.touched) {
                      <div class="mt-1 text-xs text-rose-700">
                        {{ 'common.company' | translate }} {{ 'common.required' | translate }}
                      </div>
                    }
                  </div>
                </div>
              }
              @if (createNewCompanyControl.value) {
                <div class="space-y-5 bg-slate-50 p-4 border border-slate-400">
                  <div>
                    <label for="companyName" class="label">{{ 'common.company' | translate }} {{ 'common.name' | translate }} *</label>
                    <input
                      id="companyName"
                      type="text"
                      class="input"
                      formControlName="companyName"
                      [class.border-rose-300]="form.get('companyName')?.invalid && form.get('companyName')?.touched">
                    @if (form.get('companyName')?.invalid && form.get('companyName')?.touched) {
                      <div class="mt-1 text-xs text-rose-700">
                        {{ 'common.company' | translate }} {{ 'common.name' | translate }} {{ 'common.required' | translate }}
                      </div>
                    }
                  </div>
                  <div>
                    <label for="companyAddress" class="label">{{ 'common.company' | translate }} {{ 'common.address' | translate }} *</label>
                    <textarea
                      id="companyAddress"
                      class="input"
                      rows="3"
                      formControlName="companyAddress"
                    [class.border-rose-300]="form.get('companyAddress')?.invalid && form.get('companyAddress')?.touched"></textarea>
                    @if (form.get('companyAddress')?.invalid && form.get('companyAddress')?.touched) {
                      <div class="mt-1 text-xs text-rose-700">
                        {{ 'common.company' | translate }} {{ 'common.address' | translate }} {{ 'common.required' | translate }}
                      </div>
                    }
                  </div>
                </div>
              }
            </div>
            <div class="border-t border-slate-200 pt-5">
              <label class="label mb-3">{{ 'common.roles' | translate }}</label>
              <div class="space-y-2">
                @for (role of availableRoles; track role) {
                  <label class="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      class="w-4 h-4 text-blue-600 border-slate-400 focus:ring-1 focus:ring-blue-500"
                      [value]="role.id"
                      (change)="onRoleChange($event, role.id)"
                      [checked]="isRoleSelected(role.id)">
                    <span class="text-sm font-medium text-slate-800">{{ role.name }}</span>
                  </label>
                }
              </div>
            </div>
            <div class="flex gap-3 pt-4">
              <button
                type="submit"
                [disabled]="form.invalid || saving"
                class="btn-primary flex-1">
                {{ saving ? ('profile.changing' | translate) : ('users.createBtn' | translate) }}
              </button>
              <button
                type="button"
                (click)="cancel()"
                class="btn-secondary px-6">
                {{ 'common.cancel' | translate }}
              </button>
            </div>
          </form>
        }
      </div>
    </div>
    `,
  styles: [``]
})
export class UserCreateComponent implements OnInit {
  form!: FormGroup;
  createNewCompanyControl = new FormControl(false);
  companies: Company[] = [];
  availableRoles: Role[] = [];
  selectedRoleIds: number[] = [];
  loading = true;
  saving = false;
  errorMessage = '';

  private readonly fb = inject(FormBuilder);
  private readonly userService = inject(UserService);
  private readonly companyService = inject(CompanyService);
  private readonly roleService = inject(RoleService);
  private readonly userStore = inject(UserStore);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly translate = inject(TranslateService);
  private readonly loader = inject(LoaderService);

  ngOnInit() {
    if (!this.userStore.isAdmin()) {
      this.router.navigate(['/users']);
      return;
    }

    this.form = this.fb.group({
      name: ['', [Validators.required]],
      email: ['', [Validators.required, Validators.email]],
      phone: ['', [Validators.required]],
      password: ['', [Validators.required]],
      companyId: [null],
      companyName: [''],
      companyAddress: ['']
    });

    this.loadCompanies();
    this.loadRoles();
    this.onCompanyModeChange();
  }

  loadRoles() {
    this.availableRoles = this.roleService.getRoles();
    // По умолчанию выбираем роль USER
    const userRole = this.availableRoles.find(r => r.name === 'USER');
    if (userRole) {
      this.selectedRoleIds = [userRole.id];
    }
  }

  onRoleChange(event: Event, roleId: number) {
    const isChecked = (event.target as HTMLInputElement).checked;
    if (isChecked) {
      if (!this.selectedRoleIds.includes(roleId)) {
        this.selectedRoleIds.push(roleId);
      }
    } else {
      this.selectedRoleIds = this.selectedRoleIds.filter(id => id !== roleId);
    }
  }

  isRoleSelected(roleId: number): boolean {
    return this.selectedRoleIds.includes(roleId);
  }

  onCompanyModeChange() {
    const isNewCompany = this.createNewCompanyControl.value;
    const companyIdControl = this.form.get('companyId');
    const companyNameControl = this.form.get('companyName');
    const companyAddressControl = this.form.get('companyAddress');

    if (isNewCompany) {
      companyIdControl?.clearValidators();
      companyIdControl?.setValue(null);
      companyNameControl?.setValidators([Validators.required]);
      companyAddressControl?.setValidators([Validators.required]);
    } else {
      companyIdControl?.setValidators([Validators.required]);
      companyNameControl?.clearValidators();
      companyNameControl?.setValue('');
      companyAddressControl?.clearValidators();
      companyAddressControl?.setValue('');
    }

    companyIdControl?.updateValueAndValidity();
    companyNameControl?.updateValueAndValidity();
    companyAddressControl?.updateValueAndValidity();
  }

  loadCompanies() {
    this.loading = true;
    this.loader.show();
    this.companyService.getAllCompanies().subscribe({
      next: (companies) => {
        this.companies = companies;
        this.loading = false;
        this.loader.hide();
      },
      error: () => {
        this.errorMessage = this.translate.instant('errors.failedLoadCompanies');
        this.loading = false;
        this.loader.hide();
      }
    });
  }

  onSubmit() {
    if (!this.form.valid) return;
    this.saving = true;
    this.errorMessage = '';

    const isNewCompany = this.createNewCompanyControl.value;

    if (isNewCompany) {
      // Сначала создаем компанию, потом пользователя
      this.companyService.createCompany(
        this.form.value.companyName,
        this.form.value.companyAddress
      ).subscribe({
        next: (company) => {
          const request: CreateUserAdminRequest = {
            name: this.form.value.name,
            email: this.form.value.email,
            phone: this.form.value.phone,
            password: this.form.value.password,
            companyId: company.id,
            roleIds: this.selectedRoleIds.length > 0 ? this.selectedRoleIds : undefined
          };

          this.userService.createUserAsAdmin(request).subscribe({
            next: () => this.router.navigate(['/users']),
            error: (error) => {
              this.errorMessage = error.error?.message || this.translate.instant('errors.failedUpdateUser');
              this.saving = false;
            }
          });
        },
        error: (error) => {
          this.errorMessage = error.error?.message || this.translate.instant('errors.failedLoadCompanies');
          this.saving = false;
        }
      });
    } else {
      // Используем существующую компанию
      const request: CreateUserAdminRequest = {
        name: this.form.value.name,
        email: this.form.value.email,
        phone: this.form.value.phone,
        password: this.form.value.password,
        companyId: this.form.value.companyId,
        roleIds: this.selectedRoleIds.length > 0 ? this.selectedRoleIds : undefined
      };

      this.userService.createUserAsAdmin(request).subscribe({
        next: () => this.router.navigate(['/users']),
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
}

