import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { CompanyService, Company } from '../../services/company.service';
import { AuthService } from '../../services/auth.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { AuthenticatedLayoutComponent } from '../layout/authenticated-layout.component';

@Component({
  selector: 'app-companies-list',
  standalone: true,
  imports: [CommonModule, RouterModule, TranslateModule, AuthenticatedLayoutComponent],
  template: `
    <app-authenticated-layout>
      <div class="companies-container">
        <div class="header-section">
          <h2>{{ 'companies.title' | translate }}</h2>
        </div>

      <div *ngIf="loading" class="loading">{{ 'common.loading' | translate }}</div>
      
      <div *ngIf="errorMessage" class="error-message">{{ errorMessage }}</div>

      <div *ngIf="!loading && !errorMessage" class="companies-table-container">
        <table class="companies-table">
          <thead>
            <tr>
              <th>{{ 'common.id' | translate }}</th>
              <th>{{ 'common.name' | translate }}</th>
              <th>{{ 'common.address' | translate }}</th>
              <th>{{ 'common.actions' | translate }}</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let company of companies">
              <td>{{ company.id }}</td>
              <td>{{ company.name }}</td>
              <td>{{ company.address }}</td>
              <td class="actions">
                <button class="btn btn-sm btn-info" (click)="viewCompany(company.id)">{{ 'common.view' | translate }}</button>
                <button class="btn btn-sm btn-warning" (click)="editCompany(company.id)">{{ 'common.edit' | translate }}</button>
                <button 
                  class="btn btn-sm btn-danger"
                  (click)="deleteCompany(company.id)">
                  {{ 'common.delete' | translate }}
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      </div>
    </app-authenticated-layout>
  `,
  styles: [`
    .companies-container {
      padding: 2rem;
      max-width: 1200px;
      margin: 0 auto;
    }
    .header-section {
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
      color: #c33;
      padding: 1rem;
      border-radius: 4px;
      margin-bottom: 1rem;
    }
    .companies-table-container {
      overflow-x: auto;
      background: white;
      border: 1px solid #94a3b8;
      box-shadow: 0 2px 10px rgba(0,0,0,0.15);
    }
    .companies-table {
      width: 100%;
      border-collapse: collapse;
    }
    .companies-table thead {
      background-color: #2c3e50;
      color: white;
    }
    .companies-table th,
    .companies-table td {
      padding: 1rem;
      text-align: left;
      border-bottom: 1px solid #ddd;
    }
    .companies-table tbody tr:hover {
      background-color: #f5f5f5;
    }
    .actions {
      display: flex;
      gap: 0.5rem;
    }
    .btn {
      padding: 0.5rem 1rem;
      border: 1px solid;
      cursor: pointer;
      font-size: 0.875rem;
      transition: background-color 0.2s;
    }
    .btn-sm {
      padding: 0.25rem 0.75rem;
      font-size: 0.75rem;
    }
    .btn-info {
      background-color: #3498db;
      color: white;
    }
    .btn-info:hover {
      background-color: #2980b9;
    }
    .btn-warning {
      background-color: #f39c12;
      color: white;
    }
    .btn-warning:hover {
      background-color: #e67e22;
    }
    .btn-danger {
      background-color: #e74c3c;
      color: white;
    }
    .btn-danger:hover {
      background-color: #c0392b;
    }
  `]
})
export class CompaniesListComponent implements OnInit {
  companies: Company[] = [];
  loading = true;
  errorMessage = '';

  constructor(
    private companyService: CompanyService,
    private authService: AuthService,
    private router: Router,
    private translate: TranslateService
  ) {}

  ngOnInit() {
    if (!this.authService.isAdmin()) {
      this.router.navigate(['/dashboard']);
      return;
    }

    this.loadCompanies();
  }

  loadCompanies() {
    this.loading = true;
    this.companyService.getAllCompanies().subscribe({
      next: (companies) => {
        this.companies = companies;
        this.loading = false;
      },
      error: (error) => {
        this.errorMessage = this.translate.instant('errors.failedLoadCompanies');
        this.loading = false;
        if (error.status === 401) {
          this.authService.logout();
          this.router.navigate(['/login']);
        }
      }
    });
  }

  viewCompany(id: number) {
    this.router.navigate(['/companies', id]);
  }

  editCompany(id: number) {
    this.router.navigate(['/companies', id, 'edit']);
  }

  deleteCompany(id: number) {
    if (confirm(this.translate.instant('confirm.deleteCompany'))) {
      this.companyService.deleteCompany(id).subscribe({
        next: () => this.loadCompanies(),
        error: () => this.errorMessage = this.translate.instant('errors.failedDeleteCompany')
      });
    }
  }
}
