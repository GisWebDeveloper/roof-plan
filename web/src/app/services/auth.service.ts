import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { environment } from '../../environments/environment';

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
  private apiUrl = environment.apiUrl;

  constructor(private http: HttpClient) {}

  login(credentials: AuthRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/api/auth/login`, credentials)
      .pipe(
        tap(response => {
          if (response.token) {
            localStorage.setItem('token', response.token);
            localStorage.setItem('userRoles', JSON.stringify(response.roles));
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
          }
        })
      );
  }

  logout(): void {
    localStorage.removeItem('token');
    localStorage.removeItem('userRoles');
  }

  getToken(): string | null {
    return localStorage.getItem('token');
  }

  isAuthenticated(): boolean {
    return !!this.getToken();
  }

  hasRole(role: string): boolean {
    const roles = localStorage.getItem('userRoles');
    if (!roles) return false;
    try {
      const rolesArray = JSON.parse(roles);
      return rolesArray.includes(role);
    } catch {
      return false;
    }
  }

  isAdmin(): boolean {
    return this.hasRole('ADMIN');
  }

  isOwner(): boolean {
    return this.hasRole('OWNER');
  }

  isOwnerOrAdmin(): boolean {
    return this.isOwner() || this.isAdmin();
  }
}
