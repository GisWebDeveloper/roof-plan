import { Injectable, computed, signal } from '@angular/core';
import { User } from './user.service';

@Injectable({
  providedIn: 'root'
})
export class UserStore {
  private readonly user = signal<User | null>(null);

  readonly currentUser = this.user.asReadonly();

  private readonly _isAuthenticated = computed(() => {
    return !!localStorage.getItem('token');
  });

  isAuthenticated(): boolean {
    return this._isAuthenticated();
  }

  setUser(user: User | null): void {
    this.user.set(user);
  }

  clearUser(): void {
    this.user.set(null);
  }

  getToken(): string | null {
    return localStorage.getItem('token');
  }

  hasRole(role: string): boolean {
    const user = this.user();
    if (user?.roles) {
      return user.roles.includes(role);
    }
    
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
