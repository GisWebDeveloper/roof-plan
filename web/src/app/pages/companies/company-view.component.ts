import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { CompanyService, Company } from '../../services/company.service';
import { AuthService } from '../../services/auth.service';
import { UserStore } from '../../services/user.store';
import { TranslateModule, TranslateService } from '@ngx-translate/core';

@Component({
  selector: 'app-company-view',
  standalone: true,
  imports: [CommonModule, RouterModule, TranslateModule],
  template: `
    <div class="view-container">
      <div class="view-card">
        <div class="header-section">
          <h2>{{ 'companies.detailsTitle' | translate }}</h2>
          <div class="actions">
            <button class="btn btn-primary" (click)="editCompany()">{{ 'common.edit' | translate }}</button>
          </div>
        </div>

        <div *ngIf="loading" class="loading">{{ 'common.loading' | translate }}</div>
        <div *ngIf="errorMessage" class="error-message">{{ errorMessage }}</div>

        <div *ngIf="!loading && company" class="company-details">
          <div class="detail-row">
            <span class="label">{{ 'common.id' | translate }}:</span>
            <span class="value">{{ company.id }}</span>
          </div>
          <div class="detail-row">
            <span class="label">{{ 'common.name' | translate }}:</span>
            <span class="value">{{ company.name }}</span>
          </div>
          <div class="detail-row">
            <span class="label">{{ 'common.address' | translate }}:</span>
            <span class="value">{{ company.address }}</span>
          </div>
        </div>

        <div class="back-section">
          <button class="btn btn-secondary" (click)="goBack()">{{ 'companies.backToCompanies' | translate }}</button>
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
    .company-details {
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
    .back-section {
      margin-top: 2rem;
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
export class CompanyViewComponent implements OnInit {
  company: Company | null = null;
  loading = true;
  errorMessage = '';

  private readonly companyService = inject(CompanyService);
  private readonly userStore = inject(UserStore);
  private readonly authService = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly translate = inject(TranslateService);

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
    this.companyService.getCompanyById(id).subscribe({
      next: (company) => {
        this.company = company;
        this.loading = false;
      },
      error: (error) => {
        this.errorMessage = this.translate.instant('errors.failedLoadCompany');
        this.loading = false;
        if (error.status === 401) {
          this.authService.logout();
          this.router.navigate(['/login']);
        }
      }
    });
  }

  editCompany() {
    if (this.company) {
      this.router.navigate(['/companies', this.company.id, 'edit']);
    }
  }

  goBack() {
    this.router.navigate(['/companies']);
  }
}
