import { Component, OnInit, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { UserService, User } from '../../services/user.service';
import { AuthService } from '../../services/auth.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { CompanyService, Company } from '../../services/company.service';
import { AuthenticatedLayoutComponent } from '../layout/authenticated-layout.component';

@Component({
  selector: 'app-users-list',
  standalone: true,
  imports: [CommonModule, RouterModule, TranslateModule, FormsModule, AuthenticatedLayoutComponent],
  template: `
    <app-authenticated-layout>
      <div class="users-container">
        <div class="header-section">
          <h2>{{ 'users.title' | translate }}</h2>
          <div class="user-info" *ngIf="currentUser">
            <span>{{ 'users.loggedInAs' | translate }}: {{ currentUser.name }} ({{ currentUser.roles.join(', ') }})</span>
          </div>
          <div *ngIf="authService.isAdmin()">
            <button class="btn btn-sm btn-info" (click)="createUser()">{{ 'users.createBtn' | translate }}</button>
          </div>
        </div>

      <div *ngIf="loading" class="loading">{{ 'common.loading' | translate }}</div>
      
      <div *ngIf="errorMessage" class="error-message">{{ errorMessage }}</div>

      <div *ngIf="!loading" class="filters">
        <div class="filters-row">
          <div class="filter-item">
            <label>{{ 'common.name' | translate }}</label>
            <input class="filter-input" [value]="filterName" (input)="onFilterInput('name', $any($event.target).value)" placeholder="..." />
          </div>
          <div class="filter-item">
            <label>{{ 'common.email' | translate }}</label>
            <input class="filter-input" [value]="filterEmail" (input)="onFilterInput('email', $any($event.target).value)" placeholder="..." />
          </div>
          <div class="filter-item" *ngIf="authService.isAdmin()">
            <label>{{ 'common.company' | translate }}</label>
            <div class="company-dropdown" #companyDropdown>
              <div class="dropdown-trigger" (click)="toggleCompanyDropdown()">
                <input 
                  class="filter-input" 
                  [value]="filterCompanyName || ''" 
                  (input)="onCompanySearch($any($event.target).value)"
                  (focus)="openCompanyDropdown()"
                  placeholder="{{ 'users.filters.searchCompany' | translate }}"
                  readonly />
                <span class="dropdown-arrow">▼</span>
              </div>
              <div class="dropdown-menu" *ngIf="companyDropdownOpen">
                <div class="dropdown-search">
                  <input 
                    type="text" 
                    [(ngModel)]="companySearchQuery"
                    (input)="filterCompanies()"
                    placeholder="{{ 'users.filters.searchCompany' | translate }}"
                    class="search-input" />
                </div>
                <div class="dropdown-options">
                  <div 
                    class="dropdown-option" 
                    (click)="selectCompany('')"
                    [class.selected]="!filterCompanyName">
                    {{ 'users.filters.allCompanies' | translate }}
                  </div>
                  <div 
                    *ngFor="let company of filteredCompanies" 
                    class="dropdown-option"
                    (click)="selectCompany(company.name)"
                    [class.selected]="filterCompanyName === company.name">
                    {{ company.name }}
                  </div>
                  <div *ngIf="filteredCompanies.length === 0" class="dropdown-option no-results">
                    {{ 'users.filters.noCompanies' | translate }}
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div class="filter-item">
            <label>{{ 'users.filters.modeLabel' | translate }}</label>
            <select class="filter-select" [value]="filterMode" (change)="onModeChange($any($event.target).value)">
              <option value="AND">{{ 'users.filters.and' | translate }}</option>
              <option value="OR">{{ 'users.filters.or' | translate }}</option>
            </select>
          </div>
          <div class="filter-actions">
            <button class="btn btn-sm btn-secondary" (click)="clearFilters()">{{ 'users.filters.clear' | translate }}</button>
          </div>
        </div>
      </div>

      <div *ngIf="!loading && !errorMessage" class="users-table-container">
        <table class="users-table">
          <thead>
            <tr>
              <th>{{ 'common.id' | translate }}</th>
              <th>{{ 'common.name' | translate }}</th>
              <th>{{ 'common.email' | translate }}</th>
              <th>{{ 'common.phone' | translate }}</th>
              <th>{{ 'common.company' | translate }}</th>
              <th>{{ 'common.roles' | translate }}</th>
              <th>{{ 'common.status' | translate }}</th>
              <th>{{ 'common.actions' | translate }}</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let user of users" [class.blocked]="user.blocked">
              <td>{{ user.id }}</td>
              <td>{{ user.name }}</td>
              <td>{{ user.email }}</td>
              <td>{{ user.phone }}</td>
              <td>{{ user.companyName }}</td>
              <td>
                <span *ngFor="let role of user.roles" class="role-badge" [class]="'role-' + role.toLowerCase()">
                  {{ role }}
                </span>
              </td>
              <td>
                <span [class]="user.blocked ? 'status-blocked' : 'status-active'">
                  {{ user.blocked ? ('common.blocked' | translate) : ('common.active' | translate) }}
                </span>
              </td>
              <td class="actions">
                <button class="btn btn-sm btn-info" (click)="viewUser(user.id)">{{ 'common.view' | translate }}</button>
                <button 
                  class="btn btn-sm btn-warning" 
                  [disabled]="isCurrentUser(user)"
                  (click)="editUser(user.id)">
                  {{ 'common.edit' | translate }}
                </button>
                <button 
                  *ngIf="canBlockUnblock()"
                  class="btn btn-sm" 
                  [class.btn-danger]="!user.blocked"
                  [class.btn-success]="user.blocked"
                  [disabled]="isCurrentUser(user)"
                  (click)="toggleBlock(user)">
                  {{ user.blocked ? ('common.active' | translate) : ('common.blocked' | translate) }}
                </button>
                <button 
                  *ngIf="authService.isAdmin()"
                  class="btn btn-sm btn-danger"
                  [disabled]="isCurrentUser(user)"
                  (click)="deleteUser(user.id)">
                  {{ 'common.delete' | translate }}
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div *ngIf="!loading && !errorMessage" class="pagination">
        <div class="pagination-info">
          {{ 'users.paginationInfo' | translate:{ page: (page + 1), totalPages: totalPages, totalElements: totalElements } }}
        </div>
        <div class="pagination-controls">
          <label class="page-size">
            {{ 'common.size' | translate }}:
            <select [value]="pageSize" (change)="changePageSize($any($event.target).value)">
              <option *ngFor="let s of pageSizes" [value]="s">{{ s }}</option>
            </select>
          </label>
          <button class="btn btn-sm btn-secondary" (click)="prevPage()" [disabled]="page === 0">{{ 'common.prev' | translate }}</button>
          <button class="btn btn-sm btn-secondary" (click)="nextPage()" [disabled]="page >= totalPages - 1">{{ 'common.next' | translate }}</button>
        </div>
      </div>
      </div>
    </app-authenticated-layout>
  `,
  styles: [`
    .users-container {
      padding: 2rem;
      max-width: 1400px;
      margin: 0 auto;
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
    .user-info {
      color: #555;
      font-size: 0.9rem;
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
    .users-table-container {
      overflow-x: auto;
      background: white;
      border: 1px solid #94a3b8;
      box-shadow: 0 2px 10px rgba(0,0,0,0.15);
    }
    .users-table {
      width: 100%;
      border-collapse: collapse;
    }
    .users-table thead {
      background-color: #2c3e50;
      color: white;
    }
    .users-table th,
    .users-table td {
      padding: 1rem;
      text-align: left;
      border-bottom: 1px solid #ddd;
    }
    .users-table tbody tr:hover {
      background-color: #f5f5f5;
    }
    .users-table tbody tr.blocked {
      opacity: 0.6;
      background-color: #ffe6e6;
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
    .btn-success {
      background-color: #27ae60;
      color: white;
    }
    .btn-success:hover {
      background-color: #229954;
    }
    .btn:disabled {
      opacity: 0.5;
      cursor: not-allowed;
      pointer-events: none;
    }
    .pagination {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-top: 1rem;
      background: white;
      border: 1px solid #94a3b8;
      box-shadow: 0 2px 10px rgba(0,0,0,0.1);
      padding: 0.75rem 1rem;
    }
    .pagination-info {
      color: #555;
      font-size: 0.9rem;
    }
    .pagination-controls {
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }
    .page-size {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      color: #555;
      font-size: 0.85rem;
      margin-right: 0.5rem;
    }
    .page-size select {
      padding: 0.25rem 0.5rem;
      border: 1px solid #94a3b8;
      background: white;
    }
    .btn-secondary {
      background-color: #95a5a6;
      color: white;
    }
    .btn-secondary:hover:not(:disabled) {
      background-color: #7f8c8d;
    }

    .filters {
      margin-bottom: 1rem;
      background: white;
      border: 1px solid #94a3b8;
      box-shadow: 0 2px 10px rgba(0,0,0,0.1);
      padding: 0.75rem 1rem;
    }
    .filters-row {
      display: grid;
      grid-template-columns: 1fr 1fr 1fr 140px auto;
      gap: 0.75rem;
      align-items: end;
    }
    .filter-item label {
      display: block;
      font-size: 0.8rem;
      color: #555;
      margin-bottom: 0.25rem;
      font-weight: 500;
    }
    .filter-input, .filter-select {
      width: 100%;
      padding: 0.4rem 0.6rem;
      border: 1px solid #94a3b8;
      background: white;
    }
    .company-dropdown {
      position: relative;
      width: 100%;
    }
    .dropdown-trigger {
      position: relative;
      display: flex;
      align-items: center;
    }
    .dropdown-trigger input {
      padding-right: 2rem;
    }
    .dropdown-arrow {
      position: absolute;
      right: 0.6rem;
      pointer-events: none;
      font-size: 0.7rem;
      color: #666;
    }
    .dropdown-menu {
      position: absolute;
      top: 100%;
      left: 0;
      right: 0;
      background: white;
      border: 1px solid #94a3b8;
      box-shadow: 0 2px 8px rgba(0,0,0,0.2);
      z-index: 1000;
      max-height: 300px;
      overflow-y: auto;
      margin-top: 0.25rem;
    }
    .dropdown-search {
      padding: 0.5rem;
      border-bottom: 1px solid #cbd5e1;
    }
    .dropdown-search .search-input {
      width: 100%;
      padding: 0.4rem 0.6rem;
      border: 1px solid #94a3b8;
    }
    .dropdown-options {
      max-height: 250px;
      overflow-y: auto;
    }
    .dropdown-option {
      padding: 0.5rem 0.75rem;
      cursor: pointer;
      transition: background-color 0.2s;
    }
    .dropdown-option:hover {
      background-color: #f5f5f5;
    }
    .dropdown-option.selected {
      background-color: #e3f2fd;
      font-weight: 500;
    }
    .dropdown-option.no-results {
      color: #999;
      cursor: default;
      font-style: italic;
    }
    .dropdown-option.no-results:hover {
      background-color: transparent;
      font-size: 0.875rem;
    }
    .filter-actions {
      display: flex;
      gap: 0.5rem;
      justify-content: flex-end;
    }
  `]
})
export class UsersListComponent implements OnInit {
  users: User[] = [];
  currentUser: User | null = null;
  loading = true;
  errorMessage = '';
  page = 0;
  pageSize = 10;
  pageSizes = [5, 10, 20, 50];
  totalPages = 0;
  totalElements = 0;

  filterName = '';
  filterEmail = '';
  filterCompanyName = '';
  filterMode: 'AND' | 'OR' = 'AND';
  private filterDebounce?: any;

  // Company dropdown state
  companies: Company[] = [];
  filteredCompanies: Company[] = [];
  companyDropdownOpen = false;
  companySearchQuery = '';

  constructor(
    private userService: UserService,
    public authService: AuthService,
    private router: Router,
    private translate: TranslateService,
    private companyService: CompanyService
  ) {}

  ngOnInit() {
    if (!this.authService.isOwnerOrAdmin()) {
      this.router.navigate(['/dashboard']);
      return;
    }

    this.loadCurrentUser();
    // loadUsers будет вызван в loadCurrentUser после установки фильтра
    if (this.authService.isAdmin()) {
      this.loadCompanies();
    }
  }

  loadCompanies() {
    this.companyService.getAllCompanies().subscribe({
      next: (companies) => {
        this.companies = companies;
        this.filteredCompanies = companies;
      },
      error: () => {
        // Ignore error, companies filter will be empty
      }
    });
  }

  toggleCompanyDropdown() {
    this.companyDropdownOpen = !this.companyDropdownOpen;
    if (this.companyDropdownOpen) {
      this.filterCompanies();
    }
  }

  openCompanyDropdown() {
    this.companyDropdownOpen = true;
    this.filterCompanies();
  }

  closeCompanyDropdown() {
    this.companyDropdownOpen = false;
    this.companySearchQuery = '';
  }

  filterCompanies() {
    const query = (this.companySearchQuery || '').toLowerCase().trim();
    if (!query) {
      this.filteredCompanies = this.companies;
    } else {
      this.filteredCompanies = this.companies.filter(c => 
        c.name.toLowerCase().includes(query)
      );
    }
  }

  onCompanySearch(value: string) {
    this.companySearchQuery = value;
    this.openCompanyDropdown();
    this.filterCompanies();
  }

  selectCompany(companyName: string) {
    this.filterCompanyName = companyName;
    this.companySearchQuery = '';
    this.closeCompanyDropdown();
    this.page = 0;
    this.loadUsers();
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent) {
    const target = event.target as HTMLElement;
    if (!target.closest('.company-dropdown')) {
      this.closeCompanyDropdown();
    }
  }

  loadCurrentUser() {
    this.userService.getCurrentUser().subscribe({
      next: (user) => {
        this.currentUser = user;
        // Для OWNER автоматически устанавливаем фильтр по его компании
        if (this.authService.isOwner() && !this.authService.isAdmin() && user) {
          this.filterCompanyName = user.companyName;
        }
        // Загружаем пользователей после установки фильтра
        this.loadUsers();
      },
      error: () => {
        this.authService.logout();
        this.router.navigate(['/login']);
      }
    });
  }

  loadUsers() {
    this.loading = true;
    
    // Для OWNER всегда применяем фильтр по его компании
    let companyNameFilter = this.filterCompanyName.trim() || undefined;
    if (this.authService.isOwner() && !this.authService.isAdmin() && this.currentUser) {
      companyNameFilter = this.currentUser.companyName;
    }
    
    this.userService.getUsersPageFiltered({
      page: this.page,
      size: this.pageSize,
      name: this.filterName.trim() || undefined,
      email: this.filterEmail.trim() || undefined,
      companyName: companyNameFilter,
      mode: this.filterMode
    }).subscribe({
      next: (res) => {
        this.users = res.content;
        this.totalPages = res.totalPages;
        this.totalElements = res.totalElements;
        this.page = res.number;
        this.pageSize = res.size;
        this.loading = false;
      },
      error: (error) => {
        this.errorMessage = this.translate.instant('errors.failedLoadUsers');
        this.loading = false;
        if (error.status === 401) {
          this.authService.logout();
          this.router.navigate(['/login']);
        }
      }
    });
  }

  nextPage() {
    if (this.page < this.totalPages - 1) {
      this.page += 1;
      this.loadUsers();
    }
  }

  prevPage() {
    if (this.page > 0) {
      this.page -= 1;
      this.loadUsers();
    }
  }

  changePageSize(size: number | string) {
    const n = typeof size === 'string' ? parseInt(size, 10) : size;
    this.pageSize = Number.isFinite(n) && n > 0 ? n : 10;
    this.page = 0;
    this.loadUsers();
  }

  onModeChange(mode: 'AND' | 'OR' | string) {
    this.filterMode = (mode === 'OR' ? 'OR' : 'AND');
    this.page = 0;
    this.loadUsers();
  }

  onFilterInput(field: 'name' | 'email' | 'companyName', value: string) {
    if (field === 'name') this.filterName = value;
    if (field === 'email') this.filterEmail = value;
    if (field === 'companyName') this.filterCompanyName = value;

    // debounce, чтобы не стрелять запросом на каждый символ
    if (this.filterDebounce) clearTimeout(this.filterDebounce);
    this.filterDebounce = setTimeout(() => {
      this.page = 0;
      this.loadUsers();
    }, 350);
  }

  clearFilters() {
    this.filterName = '';
    this.filterEmail = '';
    // Для OWNER не сбрасываем фильтр компании, он всегда должен быть установлен
    if (this.authService.isAdmin()) {
      this.filterCompanyName = '';
    } else if (this.currentUser) {
      // Для OWNER восстанавливаем фильтр по его компании
      this.filterCompanyName = this.currentUser.companyName;
    }
    this.filterMode = 'AND';
    this.page = 0;
    this.loadUsers();
  }

  viewUser(id: number) {
    this.router.navigate(['/users', id]);
  }

  createUser() {
    this.router.navigate(['/users/new']);
  }

  editUser(id: number) {
    this.router.navigate(['/users', id, 'edit']);
  }

  toggleBlock(user: User) {
    if (user.blocked) {
      this.userService.unblockUser(user.id).subscribe({
        next: () => this.loadUsers(),
        error: () => this.errorMessage = this.translate.instant('errors.failedUnblockUser')
      });
    } else {
      this.userService.blockUser(user.id).subscribe({
        next: () => this.loadUsers(),
        error: () => this.errorMessage = this.translate.instant('errors.failedBlockUser')
      });
    }
  }

  deleteUser(id: number) {
    if (confirm(this.translate.instant('confirm.deleteUser'))) {
      this.userService.deleteUser(id).subscribe({
        next: () => this.loadUsers(),
        error: () => this.errorMessage = this.translate.instant('errors.failedDeleteUser')
      });
    }
  }

  canBlockUnblock(): boolean {
    return this.authService.isOwnerOrAdmin();
  }

  isCurrentUser(user: User): boolean {
    return this.currentUser !== null && this.currentUser.id === user.id;
  }
}
