import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthService } from './auth.service';
import { PageResponse } from './user.service';

export interface Company {
  id: number;
  name: string;
  address: string;
}

@Injectable({
  providedIn: 'root'
})
export class CompanyService {
  private apiUrl = environment.apiUrl;

  constructor(
    private http: HttpClient,
    private authService: AuthService
  ) {}

  private getHeaders(): HttpHeaders {
    const token = this.authService.getToken();
    return new HttpHeaders({
      'Authorization': `Bearer ${token}`
    });
  }

  getAllCompanies(): Observable<Company[]> {
    // Backward-compat helper: defaults to first page
    return this.getCompaniesPage(0, 50).pipe(map(res => res.content));
  }

  getCompaniesPage(page: number, size: number, sort: string = 'id,asc'): Observable<PageResponse<Company>> {
    const params = new HttpParams()
      .set('page', page)
      .set('size', size)
      .set('sort', sort);

    return this.http.get<PageResponse<Company>>(`${this.apiUrl}/api/companies`, {
      headers: this.getHeaders(),
      params
    });
  }

  getCompanyById(id: number): Observable<Company> {
    return this.http.get<Company>(`${this.apiUrl}/api/companies/${id}`, {
      headers: this.getHeaders()
    });
  }

  updateCompany(id: number, name: string, address: string): Observable<Company> {
    return this.http.put<Company>(`${this.apiUrl}/api/companies/${id}?name=${encodeURIComponent(name)}&address=${encodeURIComponent(address)}`, {}, {
      headers: this.getHeaders()
    });
  }

  deleteCompany(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/api/companies/${id}`, {
      headers: this.getHeaders()
    });
  }

  createCompany(name: string, address: string): Observable<Company> {
    const params = new HttpParams()
      .set('name', name)
      .set('address', address);
    return this.http.post<Company>(`${this.apiUrl}/api/admin/companies/simple`, {}, {
      headers: this.getHeaders(),
      params
    });
  }
}
