import { Component, OnInit, inject } from '@angular/core';

import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { CompanyService, Company } from '../../services/company.service';
import { UserStore } from '../../services/user.store';
import { LoaderService } from '../../services/loader.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';

@Component({
  selector: 'app-company-edit',
  standalone: true,
  imports: [ReactiveFormsModule, RouterModule, TranslateModule],
  template: `
    <div class="edit-container">
      <div class="edit-card">
        <h2>{{ 'companies.editTitle' | translate }}</h2>
    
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
              <label for="address">{{ 'common.address' | translate }} *</label>
              <textarea
                id="address"
                formControlName="address"
                class="form-control"
                rows="3"
              [class.error]="editForm.get('address')?.invalid && editForm.get('address')?.touched"></textarea>
              @if (editForm.get('address')?.invalid && editForm.get('address')?.touched) {
                <div class="error-message">
                  {{ 'common.address' | translate }} *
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
      font-family: inherit;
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
export class CompanyEditComponent implements OnInit {
  editForm!: FormGroup;
  company: Company | null = null;
  loading = true;
  saving = false;
  errorMessage = '';

  private readonly fb = inject(FormBuilder);
  private readonly companyService = inject(CompanyService);
  private readonly userStore = inject(UserStore);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly translate = inject(TranslateService);
  private readonly loader = inject(LoaderService);

  ngOnInit() {
    if (!this.userStore.isAdmin()) {
      this.router.navigate(['/dashboard']);
      return;
    }

    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.loadCompany(+id);
    }
  }

  loadCompany(id: number) {
    this.loading = true;
    this.loader.show();
    this.companyService.getCompanyById(id).subscribe({
      next: (company) => {
        this.company = company;
        this.initForm();
        this.loading = false;
        this.loader.hide();
      },
      error: () => {
        this.errorMessage = this.translate.instant('errors.failedLoadCompany');
        this.loading = false;
        this.loader.hide();
      }
    });
  }

  initForm() {
    if (!this.company) return;

    this.editForm = this.fb.group({
      name: [this.company.name, [Validators.required]],
      address: [this.company.address, [Validators.required]]
    });
  }

  onSubmit() {
    if (this.editForm.valid && this.company) {
      this.saving = true;
      this.errorMessage = '';

      const formValue = this.editForm.value;
      this.companyService.updateCompany(this.company.id, formValue.name, formValue.address).subscribe({
        next: () => {
          this.router.navigate(['/companies']);
        },
        error: (error) => {
          this.errorMessage = error.error?.message || this.translate.instant('errors.failedUpdateCompany');
          this.saving = false;
        }
      });
    }
  }

  cancel() {
    this.router.navigate(['/companies']);
  }
}
