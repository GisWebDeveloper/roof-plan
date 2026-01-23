import { Routes } from '@angular/router';
import { authGuard } from './guards/auth.guard';
import { roleGuard } from './guards/role.guard';

export const routes: Routes = [
  { 
    path: '', 
    loadComponent: () => import('./components/home/home.component').then(m => m.HomeComponent)
  },
  { 
    path: 'login', 
    loadComponent: () => import('./components/login/login.component').then(m => m.LoginComponent)
  },
  {
    path: '',
    loadComponent: () => import('./components/layout/authenticated-layout.component').then(m => m.AuthenticatedLayoutComponent),
    canActivate: [authGuard],
    children: [
      { 
        path: 'dashboard', 
        loadComponent: () => import('./components/dashboard/dashboard.component').then(m => m.DashboardComponent)
      },
      { 
        path: 'profile/edit', 
        loadComponent: () => import('./components/profile/profile-edit.component').then(m => m.ProfileEditComponent)
      },
      { 
        path: 'profile/password', 
        loadComponent: () => import('./components/profile/password-change.component').then(m => m.PasswordChangeComponent)
      },
      { 
        path: 'users', 
        loadComponent: () => import('./components/users/users-list.component').then(m => m.UsersListComponent),
        canActivate: [roleGuard],
        data: { roles: ['OWNER', 'ADMIN'] }
      },
      {
        path: 'users/new',
        loadComponent: () => import('./components/users/user-create.component').then(m => m.UserCreateComponent),
        canActivate: [roleGuard],
        data: { roles: ['ADMIN'] }
      },
      { 
        path: 'users/:id', 
        loadComponent: () => import('./components/users/user-view.component').then(m => m.UserViewComponent),
        canActivate: [roleGuard],
        data: { roles: ['OWNER', 'ADMIN'] }
      },
      { 
        path: 'users/:id/edit', 
        loadComponent: () => import('./components/users/user-edit.component').then(m => m.UserEditComponent),
        canActivate: [roleGuard],
        data: { roles: ['OWNER', 'ADMIN'] }
      },
      { 
        path: 'companies', 
        loadComponent: () => import('./components/companies/companies-list.component').then(m => m.CompaniesListComponent),
        canActivate: [roleGuard],
        data: { roles: ['ADMIN'] }
      },
      { 
        path: 'companies/:id', 
        loadComponent: () => import('./components/companies/company-view.component').then(m => m.CompanyViewComponent),
        canActivate: [roleGuard],
        data: { roles: ['ADMIN'] }
      },
      { 
        path: 'companies/:id/edit', 
        loadComponent: () => import('./components/companies/company-edit.component').then(m => m.CompanyEditComponent),
        canActivate: [roleGuard],
        data: { roles: ['ADMIN'] }
      },
      { 
        path: 'projects', 
        loadComponent: () => import('./components/projects/projects-list.component').then(m => m.ProjectsListComponent)
      },
      {
        path: 'projects/:id/editor',
        loadComponent: () => import('./components/projects/project-editor.component').then(m => m.ProjectEditorComponent),
        data: { fullBleed: true }
      }
    ]
  }
];
