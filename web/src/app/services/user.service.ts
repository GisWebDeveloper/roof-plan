import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../environments/environment';

export interface User {
  id: number;
  name: string;
  email: string;
  phone: string;
  companyId: number;
  companyName: string;
  blocked: boolean;
  roles: string[];
}

export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number; // current page (0-based)
  first: boolean;
  last: boolean;
}

export interface UpdateUserRequest {
  name: string;
  password?: string;
}

export interface UpdateUserByAdminRequest {
  name: string;
  email: string;
  phone: string;
  password?: string;
  blocked?: boolean;
  roleIds?: number[];
}

export interface CreateUserAdminRequest {
  name: string;
  email: string;
  phone: string;
  password: string;
  companyId: number;
  roleIds?: number[];
}

@Injectable({
  providedIn: 'root'
})
export class UserService {
  private apiUrl = environment.apiUrl;

  constructor(
    private http: HttpClient
  ) {}

  getCurrentUser(): Observable<User> {
    return this.http.get<User>(`${this.apiUrl}/api/users/me`);
  }

  updateOwnProfile(request: UpdateUserRequest): Observable<User> {
    return this.http.put<User>(`${this.apiUrl}/api/users/me`, request);
  }

  getAllUsers(): Observable<User[]> {
    // Backward-compat helper: defaults to first page
    return this.getUsersPage(0, 10).pipe(map(res => res.content));
  }

  getUsersPage(page: number, size: number, sort: string = 'id,asc'): Observable<PageResponse<User>> {
    const params = new HttpParams()
      .set('page', page)
      .set('size', size)
      .set('sort', sort);

    return this.http.get<PageResponse<User>>(`${this.apiUrl}/api/users`, {
      params
    });
  }

  getUsersPageFiltered(options: {
    page: number;
    size: number;
    sort?: string;
    name?: string;
    email?: string;
    companyName?: string;
    mode?: 'AND' | 'OR';
  }): Observable<PageResponse<User>> {
    const sort = options.sort ?? 'id,asc';
    let params = new HttpParams()
      .set('page', options.page)
      .set('size', options.size)
      .set('sort', sort);

    if (options.name) params = params.set('name', options.name);
    if (options.email) params = params.set('email', options.email);
    if (options.companyName) params = params.set('companyName', options.companyName);
    if (options.mode) params = params.set('mode', options.mode);

    return this.http.get<PageResponse<User>>(`${this.apiUrl}/api/users`, {
      params
    });
  }

  getUserById(id: number): Observable<User> {
    return this.http.get<User>(`${this.apiUrl}/api/users/${id}`);
  }

  updateUser(id: number, request: UpdateUserByAdminRequest): Observable<User> {
    return this.http.put<User>(`${this.apiUrl}/api/users/${id}`, request);
  }

  blockUser(id: number): Observable<User> {
    return this.http.put<User>(`${this.apiUrl}/api/users/${id}/block`, {});
  }

  unblockUser(id: number): Observable<User> {
    return this.http.put<User>(`${this.apiUrl}/api/users/${id}/unblock`, {});
  }

  deleteUser(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/api/users/${id}`);
  }

  createUserAsAdmin(request: CreateUserAdminRequest): Observable<User> {
    return this.http.post<User>(`${this.apiUrl}/api/admin/users`, request);
  }
}
