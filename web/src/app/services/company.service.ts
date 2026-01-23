import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../environments/environment';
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
    private http: HttpClient
  ) {}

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
      params
    });
  }

  getCompanyById(id: number): Observable<Company> {
    return this.http.get<Company>(`${this.apiUrl}/api/companies/${id}`);
  }

  updateCompany(id: number, name: string, address: string): Observable<Company> {
    return this.http.put<Company>(`${this.apiUrl}/api/companies/${id}?name=${encodeURIComponent(name)}&address=${encodeURIComponent(address)}`, {});
  }

  deleteCompany(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/api/companies/${id}`);
  }

  createCompany(name: string, address: string): Observable<Company> {
    const params = new HttpParams()
      .set('name', name)
      .set('address', address);
    return this.http.post<Company>(`${this.apiUrl}/api/admin/companies/simple`, {}, {
      params
    });
  }
}
