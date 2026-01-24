import { Component, OnInit, HostListener, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { ProjectService, Project, CreateProjectPayload, CreateProjectItemRequest } from '../../../services/project.service';
import { AuthService } from '../../../services/auth.service';
import { UserStore } from '../../../services/user.store';
import { LoaderService } from '../../../services/loader.service';
import { UserService, User, PageResponse } from '../../../services/user.service';
import { CompanyService, Company } from '../../../services/company.service';
import { ProjectCreateModalComponent } from '../project-create-modal/project-create-modal.component';

@Component({
  selector: 'app-projects-list',
  standalone: true,
  imports: [CommonModule, RouterModule, TranslateModule, FormsModule, ProjectCreateModalComponent],
  templateUrl: './projects-list.component.html',
  styleUrls: ['./projects-list.component.css']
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

  private readonly projectService = inject(ProjectService);
  readonly userStore = inject(UserStore);
  private readonly authService = inject(AuthService);
  private readonly userService = inject(UserService);
  private readonly companyService = inject(CompanyService);
  private readonly router = inject(Router);
  private readonly translate = inject(TranslateService);
  private readonly loader = inject(LoaderService);

  ngOnInit() {
    this.isOwnerOrAdmin = this.userStore.isOwnerOrAdmin();
    this.isAdmin = this.userStore.isAdmin();
    
    const user = this.userStore.currentUser();
    if (user) {
      this.currentUser = user;
      if (!this.isAdmin) {
        // For OWNER and USER, set company filter to their company
        this.filterCompanyId = user.companyId;
        this.selectedCompanyName = user.companyName;
      }
      // Load companies and users after current user is loaded
      this.loadCompanies();
      this.loadUsers();
      this.loadProjects();
    } else {
      this.currentUser = null;
      // Still try to load if user loading fails
      this.loadCompanies();
      this.loadProjects();
    }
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
    this.loader.show();
    const companyId = this.filterCompanyId !== undefined && this.filterCompanyId !== null ? this.filterCompanyId : undefined;
    const userId = this.filterUserId !== undefined && this.filterUserId !== null ? this.filterUserId : undefined;

    this.projectService.getProjectsPage(this.currentPage, this.pageSize, companyId, userId).subscribe({
      next: (response: PageResponse<Project>) => {
        this.projects = response.content;
        this.totalPages = response.totalPages;
        this.totalElements = response.totalElements;
        this.loading = false;
        this.loader.hide();
      },
      error: (error) => {
        console.error('Error loading projects:', error);
        this.loading = false;
        this.loader.hide();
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

  onCreateProject(data: CreateProjectPayload): void {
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

  createProjectItems(projectId: number, items: CreateProjectItemRequest[]): void {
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
