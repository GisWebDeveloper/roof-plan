import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../environments/environment';
import { PageResponse } from './user.service';

export interface Project {
  id: number;
  name: string;
  userId: number;
  userName: string;
  companyId: number;
  companyName: string;
  createDate: string;
}

export interface ProjectItem {
  id: number;
  projectId: number;
  name: string;
  data: string | null;
  createDate: string;
  updateDate: string;
}

export interface CreateProjectRequest {
  name: string;
}

export interface UpdateProjectRequest {
  name: string;
}

export interface CreateProjectItemRequest {
  name: string;
  data?: string;
}

/** Payload emitted by create modal and consumed by projects-list.onCreateProject */
export interface CreateProjectPayload {
  name: string;
  type: 'template' | 'side';
  template?: string;
  sideLengths?: Record<string, number>;
  items?: CreateProjectItemRequest[];
}

export interface UpdateProjectItemRequest {
  name: string;
  data?: string;
}

@Injectable({
  providedIn: 'root'
})
export class ProjectService {
  private apiUrl = `${environment.apiUrl}/api/projects`;

  constructor(
    private http: HttpClient
  ) {}

  getProjectsPage(page: number = 0, size: number = 10, companyId?: number, userId?: number): Observable<PageResponse<Project>> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());
    
    if (companyId !== undefined && companyId !== null) {
      params = params.set('companyId', companyId.toString());
    }
    
    if (userId !== undefined && userId !== null) {
      params = params.set('userId', userId.toString());
    }

    return this.http.get<PageResponse<Project>>(this.apiUrl, { 
      params 
    });
  }

  getProject(id: number): Observable<Project> {
    return this.http.get<Project>(`${this.apiUrl}/${id}`);
  }

  createProject(request: CreateProjectRequest): Observable<Project> {
    return this.http.post<Project>(this.apiUrl, request);
  }

  updateProject(id: number, request: UpdateProjectRequest): Observable<Project> {
    return this.http.put<Project>(`${this.apiUrl}/${id}`, request);
  }

  deleteProject(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  getProjectItemsPage(projectId: number, page: number = 0, size: number = 10): Observable<PageResponse<ProjectItem>> {
    const params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());

    return this.http.get<PageResponse<ProjectItem>>(`${this.apiUrl}/${projectId}/items`, { 
      params 
    });
  }

  getProjectItem(projectId: number, itemId: number): Observable<ProjectItem> {
    return this.http.get<ProjectItem>(`${this.apiUrl}/${projectId}/items/${itemId}`);
  }

  createProjectItem(projectId: number, request: CreateProjectItemRequest): Observable<ProjectItem> {
    return this.http.post<ProjectItem>(`${this.apiUrl}/${projectId}/items`, request);
  }

  updateProjectItem(projectId: number, itemId: number, request: UpdateProjectItemRequest): Observable<ProjectItem> {
    return this.http.put<ProjectItem>(`${this.apiUrl}/${projectId}/items/${itemId}`, request);
  }

  deleteProjectItem(projectId: number, itemId: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${projectId}/items/${itemId}`);
  }
}
