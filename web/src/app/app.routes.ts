import { Routes } from '@angular/router';
import { HomeComponent } from './components/home/home.component';
import { LoginComponent } from './components/login/login.component';
import { DashboardComponent } from './components/dashboard/dashboard.component';
import { UsersListComponent } from './components/users/users-list.component';
import { UserViewComponent } from './components/users/user-view.component';
import { UserEditComponent } from './components/users/user-edit.component';
import { UserCreateComponent } from './components/users/user-create.component';
import { CompaniesListComponent } from './components/companies/companies-list.component';
import { CompanyEditComponent } from './components/companies/company-edit.component';
import { CompanyViewComponent } from './components/companies/company-view.component';
import { ProfileEditComponent } from './components/profile/profile-edit.component';
import { PasswordChangeComponent } from './components/profile/password-change.component';
import { ProjectsListComponent } from './components/projects/projects-list.component';
import { ProjectEditorComponent } from './components/projects/project-editor.component';
import { authGuard } from './guards/auth.guard';
import { roleGuard } from './guards/role.guard';

export const routes: Routes = [
  { path: '', component: HomeComponent },
  { path: 'login', component: LoginComponent },
  { 
    path: 'dashboard', 
    component: DashboardComponent,
    canActivate: [authGuard]
  },
  { 
    path: 'profile/edit', 
    component: ProfileEditComponent,
    canActivate: [authGuard]
  },
  { 
    path: 'profile/password', 
    component: PasswordChangeComponent,
    canActivate: [authGuard]
  },
  { 
    path: 'users', 
    component: UsersListComponent,
    canActivate: [authGuard, roleGuard],
    data: { roles: ['OWNER', 'ADMIN'] }
  },
  {
    path: 'users/new',
    component: UserCreateComponent,
    canActivate: [authGuard, roleGuard],
    data: { roles: ['ADMIN'] }
  },
  { 
    path: 'users/:id', 
    component: UserViewComponent,
    canActivate: [authGuard, roleGuard],
    data: { roles: ['OWNER', 'ADMIN'] }
  },
  { 
    path: 'users/:id/edit', 
    component: UserEditComponent,
    canActivate: [authGuard, roleGuard],
    data: { roles: ['OWNER', 'ADMIN'] }
  },
  { 
    path: 'companies', 
    component: CompaniesListComponent,
    canActivate: [authGuard, roleGuard],
    data: { roles: ['ADMIN'] }
  },
  { 
    path: 'companies/:id', 
    component: CompanyViewComponent,
    canActivate: [authGuard, roleGuard],
    data: { roles: ['ADMIN'] }
  },
  { 
    path: 'companies/:id/edit', 
    component: CompanyEditComponent,
    canActivate: [authGuard, roleGuard],
    data: { roles: ['ADMIN'] }
  },
  { 
    path: 'projects', 
    component: ProjectsListComponent,
    canActivate: [authGuard]
  },
  {
    path: 'projects/:id/editor',
    component: ProjectEditorComponent,
    canActivate: [authGuard]
  }
];
