import { Component, OnInit, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { ProjectService, Project } from '../../services/project.service';
import { AuthService } from '../../services/auth.service';
import { UserService, User, PageResponse } from '../../services/user.service';
import { CompanyService, Company } from '../../services/company.service';
import { AuthenticatedLayoutComponent } from '../layout/authenticated-layout.component';
import { ProjectCreateModalComponent } from './project-create-modal.component';

@Component({
  selector: 'app-projects-list',
  standalone: true,
  imports: [CommonModule, RouterModule, TranslateModule, AuthenticatedLayoutComponent, FormsModule, ProjectCreateModalComponent],
  template: `
    <app-authenticated-layout>
      <div class="card-paper p-6">
          <div class="flex items-center justify-between mb-6">
            <h1 class="text-2xl font-semibold text-slate-900">{{ 'projects.title' | translate }}</h1>
            <button 
              (click)="openCreateModal()"
              class="btn-primary">
              {{ 'projects.create' | translate }}
            </button>
          </div>

          <!-- Create Project Modal -->
          <app-project-create-modal
            [(isOpen)]="showCreateModal"
            (createProject)="onCreateProject($event)">
          </app-project-create-modal>

          <!-- Filters -->
          <div class="mb-4 flex gap-4 items-end">
            <!-- Company Filter -->
            <div class="flex-1">
              <label class="block text-sm font-medium text-slate-700 mb-1">
                {{ 'projects.filters.company' | translate }}
              </label>
              <div class="relative" *ngIf="isAdmin">
                <div class="company-dropdown" #companyDropdown>
                  <div class="dropdown-trigger" (click)="toggleCompanyDropdown()">
                    <input 
                      class="input" 
                      [value]="selectedCompanyName || ''" 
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
                        (click)="selectCompany(null)"
                        [class.selected]="!filterCompanyId">
                        {{ 'users.filters.allCompanies' | translate }}
                      </div>
                      <div 
                        *ngFor="let company of filteredCompanies" 
                        class="dropdown-option"
                        (click)="selectCompany(company)"
                        [class.selected]="filterCompanyId === company.id">
                        {{ company.name }}
                      </div>
                      <div *ngIf="filteredCompanies.length === 0" class="dropdown-option no-results">
                        {{ 'users.filters.noCompanies' | translate }}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <input 
                *ngIf="!isAdmin"
                type="text"
                [value]="selectedCompanyName || ''"
                [disabled]="true"
                class="input opacity-60 cursor-not-allowed" />
            </div>
            
            <!-- User Filter -->
            <div class="flex-1" *ngIf="isOwnerOrAdmin || isAdmin">
              <label class="block text-sm font-medium text-slate-700 mb-1">
                {{ 'projects.filters.user' | translate }}
              </label>
              <div class="relative">
                <div class="user-dropdown" #userDropdown>
                  <div class="dropdown-trigger" (click)="toggleUserDropdown()">
                    <input 
                      class="input" 
                      [value]="selectedUserName || ''" 
                      (input)="onUserSearch($any($event.target).value)"
                      (focus)="openUserDropdown()"
                      placeholder="{{ 'projects.filters.searchUser' | translate }}"
                      readonly />
                    <span class="dropdown-arrow">▼</span>
                  </div>
                  <div class="dropdown-menu" *ngIf="userDropdownOpen">
                    <div class="dropdown-search">
                      <input 
                        type="text" 
                        [(ngModel)]="userSearchQuery"
                        (input)="filterUsers()"
                        placeholder="{{ 'projects.filters.searchUser' | translate }}"
                        class="search-input" />
                    </div>
                    <div class="dropdown-options">
                      <div 
                        class="dropdown-option" 
                        (click)="selectUser(null)"
                        [class.selected]="!filterUserId">
                        {{ 'projects.filters.allUsers' | translate }}
                      </div>
                      <div 
                        *ngFor="let user of filteredUsers" 
                        class="dropdown-option"
                        (click)="selectUser(user)"
                        [class.selected]="filterUserId === user.id">
                        {{ user.name }} ({{ user.email }})
                      </div>
                      <div *ngIf="filteredUsers.length === 0" class="dropdown-option no-results">
                        {{ 'projects.filters.noUsers' | translate }}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            
            <button 
              (click)="clearFilters()"
              class="btn-secondary">
              {{ 'users.filters.clear' | translate }}
            </button>
          </div>

          <!-- Loading -->
          <div *ngIf="loading" class="text-center py-8">
            <div class="text-slate-600">{{ 'common.loading' | translate }}</div>
          </div>

          <!-- Projects Table -->
          <div *ngIf="!loading" class="overflow-x-auto">
            <table class="table">
              <thead>
                <tr>
                  <th>{{ 'projects.name' | translate }}</th>
                  <th *ngIf="isOwnerOrAdmin">{{ 'projects.user' | translate }}</th>
                  <th *ngIf="isAdmin">{{ 'projects.company' | translate }}</th>
                  <th>{{ 'projects.createDate' | translate }}</th>
                  <th>{{ 'common.actions' | translate }}</th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let project of projects">
                  <td>
                    <div *ngIf="editingProjectId !== project.id; else editNameTpl">
                      {{ project.name }}
                    </div>
                    <ng-template #editNameTpl>
                      <input
                        class="input"
                        type="text"
                        [(ngModel)]="editingName"
                        [disabled]="savingEdit"
                        (keydown.enter)="saveInlineEdit(project)"
                        (keydown.escape)="cancelInlineEdit()" />
                    </ng-template>
                  </td>
                  <td *ngIf="isOwnerOrAdmin">{{ project.userName }}</td>
                  <td *ngIf="isAdmin">{{ project.companyName }}</td>
                  <td>{{ formatDate(project.createDate) }}</td>
                  <td>
                    <div class="flex gap-2">
                      <button 
                        (click)="viewProject(project.id)"
                        class="btn-secondary text-sm px-3 py-1">
                        {{ 'common.view' | translate }}
                      </button>
                      <button
                        (click)="openEditor(project.id)"
                        class="btn-secondary text-sm px-3 py-1"
                        [disabled]="editingProjectId === project.id || savingEdit"
                        [class.opacity-50]="editingProjectId === project.id || savingEdit"
                        [class.cursor-not-allowed]="editingProjectId === project.id || savingEdit"
                        title="Editor">
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" class="h-4 w-4">
                          <path fill="currentColor" d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zm2.92 2.83H5v-.92l9.06-9.06.92.92L5.92 20.08zM20.71 7.04a1.003 1.003 0 0 0 0-1.42l-2.34-2.34a1.003 1.003 0 0 0-1.42 0l-1.83 1.83 3.75 3.75 1.84-1.82z"/>
                        </svg>
                      </button>
                      <button
                        *ngIf="editingProjectId !== project.id"
                        (click)="startInlineEdit(project)"
                        class="btn-secondary text-sm px-3 py-1">
                        {{ 'common.edit' | translate }}
                      </button>
                      <button
                        *ngIf="editingProjectId === project.id"
                        (click)="saveInlineEdit(project)"
                        [disabled]="savingEdit || !editingName.trim()"
                        class="btn-primary text-sm px-3 py-1"
                        [class.opacity-50]="savingEdit || !editingName.trim()"
                        [class.cursor-not-allowed]="savingEdit || !editingName.trim()">
                        {{ 'common.save' | translate }}
                      </button>
                      <button
                        *ngIf="editingProjectId === project.id"
                        (click)="cancelInlineEdit()"
                        [disabled]="savingEdit"
                        class="btn-secondary text-sm px-3 py-1"
                        [class.opacity-50]="savingEdit"
                        [class.cursor-not-allowed]="savingEdit">
                        {{ 'common.cancel' | translate }}
                      </button>
                      <button 
                        (click)="deleteProject(project.id)"
                        [disabled]="editingProjectId === project.id || savingEdit"
                        class="btn-secondary text-sm px-3 py-1 text-red-600 hover:text-red-700">
                        {{ 'common.delete' | translate }}
                      </button>
                    </div>
                  </td>
                </tr>
                <tr *ngIf="projects.length === 0">
                  <td [attr.colspan]="isAdmin ? 5 : (isOwnerOrAdmin ? 4 : 3)" class="text-center py-4 text-slate-500">
                    {{ 'projects.noProjects' | translate }}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <!-- Pagination -->
          <div *ngIf="!loading && totalPages > 1" class="mt-4 flex items-center justify-between">
            <div class="text-sm text-slate-600">
              {{ 'users.paginationInfo' | translate: { page: currentPage + 1, totalPages: totalPages, totalElements: totalElements } }}
            </div>
            <div class="flex gap-2">
              <button 
                (click)="goToPage(currentPage - 1)"
                [disabled]="currentPage === 0"
                class="btn-secondary"
                [class.opacity-50]="currentPage === 0"
                [class.cursor-not-allowed]="currentPage === 0">
                {{ 'common.prev' | translate }}
              </button>
              <span class="px-4 py-2 text-sm text-slate-700">
                {{ currentPage + 1 }} / {{ totalPages }}
              </span>
              <button 
                (click)="goToPage(currentPage + 1)"
                [disabled]="currentPage >= totalPages - 1"
                class="btn-secondary"
                [class.opacity-50]="currentPage >= totalPages - 1"
                [class.cursor-not-allowed]="currentPage >= totalPages - 1">
                {{ 'common.next' | translate }}
              </button>
            </div>
          </div>
        </div>
    </app-authenticated-layout>
  `,
  styles: [`
    .company-dropdown, .user-dropdown {
      position: relative;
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
      right: 0.75rem;
      pointer-events: none;
      color: #666;
      font-size: 0.75rem;
    }
    .dropdown-menu {
      position: absolute;
      top: 100%;
      left: 0;
      right: 0;
      background: white;
      border: 1px solid #94a3b8;
      box-shadow: 0 4px 6px rgba(0, 0, 0, 0.15);
      z-index: 1000;
      max-height: 300px;
      overflow-y: auto;
      margin-top: 0.25rem;
    }
    .dropdown-search {
      padding: 0.5rem;
      border-bottom: 1px solid #cbd5e1;
      position: sticky;
      top: 0;
      background: white;
      z-index: 1;
    }
    .search-input {
      width: 100%;
      padding: 0.5rem;
      border: 1px solid #94a3b8;
      font-size: 0.875rem;
    }
    .dropdown-options {
      max-height: 250px;
      overflow-y: auto;
    }
    .dropdown-option {
      padding: 0.75rem 1rem;
      cursor: pointer;
      border-bottom: 1px solid #f0f0f0;
      font-size: 0.875rem;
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
    .dropdown-option:last-child {
      border-bottom: none;
    }
  `]
})
export class ProjectsListComponent implements OnInit {
  projects: Project[] = [];
  loading = false;
  editingProjectId: number | null = null;
  editingName = '';
  savingEdit = false;

  currentPage = 0;
  pageSize = 10;
  totalPages = 0;
  totalElements = 0;

  filterCompanyId?: number;
  filterUserId?: number;
  selectedCompanyName: string = '';
  selectedUserName: string = '';

  isOwnerOrAdmin = false;
  isAdmin = false;
  currentUser: User | null = null;

  // Company dropdown
  companyDropdownOpen = false;
  companies: Company[] = [];
  filteredCompanies: Company[] = [];
  companySearchQuery = '';

  // User dropdown
  userDropdownOpen = false;
  users: User[] = [];
  filteredUsers: User[] = [];
  userSearchQuery = '';

  // Create modal
  showCreateModal = false;

  constructor(
    private projectService: ProjectService,
    private authService: AuthService,
    private userService: UserService,
    private companyService: CompanyService,
    private router: Router,
    private translate: TranslateService
  ) {}

  ngOnInit() {
    this.isOwnerOrAdmin = this.authService.isOwnerOrAdmin();
    this.isAdmin = this.authService.isAdmin();
    this.loadCurrentUser();
  }

  loadCurrentUser() {
    this.userService.getCurrentUser().subscribe({
      next: (user) => {
        this.currentUser = user;
        if (!this.isAdmin && user) {
          // For OWNER and USER, set company filter to their company
          this.filterCompanyId = user.companyId;
          this.selectedCompanyName = user.companyName;
        }
        // Load companies and users after current user is loaded
        this.loadCompanies();
        this.loadUsers();
        this.loadProjects();
      },
      error: () => {
        this.currentUser = null;
        // Still try to load if user loading fails
        this.loadCompanies();
        this.loadProjects();
      }
    });
  }

  loadCompanies() {
    if (this.isAdmin) {
      this.companyService.getAllCompanies().subscribe({
        next: (companies) => {
          this.companies = companies;
          this.filteredCompanies = companies;
        },
        error: () => {
          this.companies = [];
          this.filteredCompanies = [];
        }
      });
    }
  }

  loadUsers() {
    if (this.isAdmin) {
      // For ADMIN: load users filtered by selected company, or all users if no company selected
      if (this.filterCompanyId) {
        const selectedCompany = this.companies.find(c => c.id === this.filterCompanyId);
        if (selectedCompany) {
          this.userService.getUsersPageFiltered({
            page: 0,
            size: 1000,
            companyName: selectedCompany.name
          }).subscribe({
            next: (response) => {
              this.users = response.content;
              this.filteredUsers = response.content;
            },
            error: () => {
              this.users = [];
              this.filteredUsers = [];
            }
          });
        } else {
          // Company not found in list, load all users
          this.userService.getUsersPage(0, 1000).subscribe({
            next: (response) => {
              this.users = response.content;
              this.filteredUsers = response.content;
            },
            error: () => {
              this.users = [];
              this.filteredUsers = [];
            }
          });
        }
      } else {
        // No company filter, load all users
        this.userService.getUsersPage(0, 1000).subscribe({
          next: (response) => {
            this.users = response.content;
            this.filteredUsers = response.content;
          },
          error: () => {
            this.users = [];
            this.filteredUsers = [];
          }
        });
      }
    } else if (this.isOwnerOrAdmin && this.currentUser) {
      // For OWNER: load only users from their company
      this.userService.getUsersPageFiltered({
        page: 0,
        size: 1000,
        companyName: this.currentUser.companyName
      }).subscribe({
        next: (response) => {
          this.users = response.content;
          this.filteredUsers = response.content;
        },
        error: () => {
          this.users = [];
          this.filteredUsers = [];
        }
      });
    }
  }

  loadProjects() {
    this.loading = true;
    const companyId = this.filterCompanyId !== undefined && this.filterCompanyId !== null ? this.filterCompanyId : undefined;
    const userId = this.filterUserId !== undefined && this.filterUserId !== null ? this.filterUserId : undefined;
    
    this.projectService.getProjectsPage(this.currentPage, this.pageSize, companyId, userId).subscribe({
      next: (response: PageResponse<Project>) => {
        this.projects = response.content;
        this.totalPages = response.totalPages;
        this.totalElements = response.totalElements;
        this.loading = false;
      },
      error: (error) => {
        console.error('Error loading projects:', error);
        this.loading = false;
        alert(this.translate.instant('errors.failedLoadProjects'));
      }
    });
  }

  onFilterChange() {
    this.currentPage = 0;
    if (this.isAdmin) {
      this.loadUsers(); // Reload users when company filter changes
    }
    this.loadProjects();
  }

  clearFilters() {
    this.filterCompanyId = undefined;
    this.filterUserId = undefined;
    this.selectedCompanyName = '';
    this.selectedUserName = '';
    if (this.isAdmin) {
      this.loadUsers();
    } else if (this.currentUser) {
      // For OWNER/USER, reset to their company
      this.filterCompanyId = this.currentUser.companyId;
      this.selectedCompanyName = this.currentUser.companyName;
    }
    this.currentPage = 0;
    this.loadProjects();
  }

  // Company dropdown methods
  toggleCompanyDropdown() {
    this.companyDropdownOpen = !this.companyDropdownOpen;
  }

  openCompanyDropdown() {
    this.companyDropdownOpen = true;
  }

  onCompanySearch(query: string) {
    this.companySearchQuery = query;
    this.filterCompanies();
  }

  filterCompanies() {
    if (!this.companySearchQuery.trim()) {
      this.filteredCompanies = this.companies;
    } else {
      const query = this.companySearchQuery.toLowerCase();
      this.filteredCompanies = this.companies.filter(c => 
        c.name.toLowerCase().includes(query)
      );
    }
  }

  selectCompany(company: Company | null) {
    if (company) {
      this.filterCompanyId = company.id;
      this.selectedCompanyName = company.name;
    } else {
      this.filterCompanyId = undefined;
      this.selectedCompanyName = '';
    }
    this.companyDropdownOpen = false;
    this.filterUserId = undefined;
    this.selectedUserName = '';
    this.onFilterChange();
  }

  // User dropdown methods
  toggleUserDropdown() {
    this.userDropdownOpen = !this.userDropdownOpen;
  }

  openUserDropdown() {
    if (this.users.length === 0) {
      this.loadUsers();
    }
    this.userDropdownOpen = true;
  }

  onUserSearch(query: string) {
    this.userSearchQuery = query;
    this.filterUsers();
  }

  filterUsers() {
    if (!this.userSearchQuery.trim()) {
      this.filteredUsers = this.users;
    } else {
      const query = this.userSearchQuery.toLowerCase();
      this.filteredUsers = this.users.filter(u => 
        u.name.toLowerCase().includes(query) ||
        u.email.toLowerCase().includes(query)
      );
    }
  }

  selectUser(user: User | null) {
    if (user) {
      this.filterUserId = user.id;
      this.selectedUserName = user.name;
    } else {
      this.filterUserId = undefined;
      this.selectedUserName = '';
    }
    this.userDropdownOpen = false;
    this.currentPage = 0;
    this.loadProjects();
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent) {
    const target = event.target as HTMLElement;
    if (!target.closest('.company-dropdown')) {
      this.companyDropdownOpen = false;
    }
    if (!target.closest('.user-dropdown')) {
      this.userDropdownOpen = false;
    }
  }

  goToPage(page: number) {
    if (page >= 0 && page < this.totalPages) {
      this.currentPage = page;
      this.loadProjects();
    }
  }

  viewProject(id: number) {
    this.router.navigate(['/projects', id]);
  }

  openEditor(id: number) {
    this.router.navigate(['/projects', id, 'editor']);
  }

  startInlineEdit(project: Project) {
    this.editingProjectId = project.id;
    this.editingName = project.name ?? '';
  }

  cancelInlineEdit() {
    this.editingProjectId = null;
    this.editingName = '';
    this.savingEdit = false;
  }

  saveInlineEdit(project: Project) {
    const name = (this.editingName || '').trim();
    if (!name) return;
    if (this.savingEdit) return;

    this.savingEdit = true;
    this.projectService.updateProject(project.id, { name }).subscribe({
      next: (updated) => {
        project.name = updated.name;
        this.cancelInlineEdit();
      },
      error: (error) => {
        console.error('Error updating project:', error);
        this.savingEdit = false;
        alert(this.translate.instant('errors.failedUpdateProject') || 'Не удалось обновить проект');
      }
    });
  }

  openCreateModal(): void {
    this.showCreateModal = true;
  }

  onCreateProject(data: { name: string; type: 'template' | 'side'; template?: string; sideLengths?: Record<string, number>; items?: any[] }): void {
    this.projectService.createProject({ name: data.name }).subscribe({
      next: (project) => {
        // If template project with items, create items
        if (data.items && data.items.length > 0) {
          this.createProjectItems(project.id, data.items);
        } else {
          // Navigate to editor for blank projects
          this.router.navigate(['/projects', project.id, 'editor']);
        }
        this.loadProjects();
      },
      error: (error) => {
        console.error('Error creating project:', error);
        alert(this.translate.instant('errors.failedCreateProject'));
      }
    });
  }

  createProjectItems(projectId: number, items: any[]): void {
    if (!items || items.length === 0) {
      this.router.navigate(['/projects', projectId, 'editor']);
      return;
    }

    console.log('Creating project items:', items.length, items);

    const createObservables = items.map((item, index) => {
      console.log(`Creating item ${index + 1}/${items.length}:`, item.name, item.data ? 'with data' : 'no data');
      return this.projectService.createProjectItem(projectId, {
        name: item.name,
        data: item.data
      }).pipe(
        catchError((error) => {
          console.error(`Error creating project item ${index + 1} (${item.name}):`, error);
          return of(null); // Continue even if one fails
        })
      );
    });

    forkJoin(createObservables).subscribe({
      next: (results) => {
        const successCount = results.filter(r => r !== null).length;
        console.log(`Successfully created ${successCount}/${items.length} items`);
        // Small delay to ensure items are saved on server
        setTimeout(() => {
          this.router.navigate(['/projects', projectId, 'editor']);
        }, 800);
      },
      error: (error) => {
        console.error('Error creating project items:', error);
        // Navigate anyway
        this.router.navigate(['/projects', projectId, 'editor']);
      }
    });
  }

  deleteProject(id: number) {
    if (confirm(this.translate.instant('projects.confirmDelete'))) {
      this.projectService.deleteProject(id).subscribe({
        next: () => {
          this.loadProjects();
        },
        error: (error) => {
          console.error('Error deleting project:', error);
          alert(this.translate.instant('errors.failedDeleteProject'));
        }
      });
    }
  }

  formatDate(dateString: string): string {
    return new Date(dateString).toLocaleDateString();
  }
}
