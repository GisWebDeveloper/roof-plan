import { inject } from '@angular/core';
import { Router, CanActivateFn } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { UserStore } from '../services/user.store';
import { UserService } from '../services/user.service';

export const authGuard: CanActivateFn = async (route, state) => {
  const userStore = inject(UserStore);
  const userService = inject(UserService);
  const router = inject(Router);

  if (!userStore.isAuthenticated()) {
    router.navigate(['/login']);
    return false;
  }

  // Егер user store-да user жоқ болса, жүктеу
  if (!userStore.currentUser()) {
    try {
      const user = await firstValueFrom(userService.getCurrentUser());
      userStore.setUser(user);
    } catch {
      router.navigate(['/login']);
      return false;
    }
  }

  return true;
};
