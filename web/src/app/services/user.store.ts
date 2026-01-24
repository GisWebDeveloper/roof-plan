import { Injectable, computed, signal } from '@angular/core';
import { User } from './user.service';

@Injectable({
  providedIn: 'root'
})
export class UserStore {
  private readonly user = signal<User | null>(null);
  // Signal to track token presence for reactive updates
  private readonly hasToken = signal<boolean>(!!localStorage.getItem('token'));

  readonly currentUser = this.user.asReadonly();

  /** Authenticated = has valid token. User may be loaded lazily by auth guard. */
  readonly isAuthenticated = computed(() => this.hasToken());

  setUser(user: User | null): void {
    this.user.set(user);
    // Update token signal when user is set
    this.hasToken.set(!!localStorage.getItem('token'));
  }

  clearUser(): void {
    this.user.set(null);
    // Update token signal when user is cleared
    this.hasToken.set(false);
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

  readonly isAdmin = computed(() => this.hasRole('ADMIN'));

  readonly isOwner = computed(() => this.hasRole('OWNER'));

  readonly isOwnerOrAdmin = computed(() => this.isOwner() || this.isAdmin());
}
