import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { UserStore } from './user.store';
import { User } from './user.service';

export interface AuthRequest {
  login: string; // email или phone
  password: string;
}

export interface RegisterRequest {
  name: string;
  email: string;
  phone: string;
  password: string;
  companyName: string;
  companyAddress: string;
}

export interface AuthResponse {
  token: string;
  id: number;
  name: string;
  email: string;
  phone: string;
  companyId: number;
  companyName: string;
  roles: string[];
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly apiUrl = environment.apiUrl;
  private readonly http = inject(HttpClient);
  private readonly userStore = inject(UserStore);

  login(credentials: AuthRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/api/auth/login`, credentials)
      .pipe(
        tap(response => {
          if (response.token) {
            localStorage.setItem('token', response.token);
            localStorage.setItem('userRoles', JSON.stringify(response.roles));
            
            // Set user in store to avoid additional API call in auth guard
            const user: User = {
              id: response.id,
              name: response.name,
              email: response.email,
              phone: response.phone,
              companyId: response.companyId,
              companyName: response.companyName,
              roles: response.roles,
              blocked: false // Newly logged in user shouldn't be blocked
            };
            this.userStore.setUser(user);
          }
        })
      );
  }

  register(data: RegisterRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/api/auth/register`, data)
      .pipe(
        tap(response => {
          if (response.token) {
            localStorage.setItem('token', response.token);
            localStorage.setItem('userRoles', JSON.stringify(response.roles));
            
            // Set user in store to avoid additional API call in auth guard
            const user: User = {
              id: response.id,
              name: response.name,
              email: response.email,
              phone: response.phone,
              companyId: response.companyId,
              companyName: response.companyName,
              roles: response.roles,
              blocked: false // Newly registered user shouldn't be blocked
            };
            this.userStore.setUser(user);
          }
        })
      );
  }

  logout(): void {
    localStorage.removeItem('token');
    localStorage.removeItem('userRoles');
    this.userStore.clearUser();
  }
}
