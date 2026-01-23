import { Injectable } from '@angular/core';

export interface Role {
  id: number;
  name: string;
}

@Injectable({
  providedIn: 'root'
})
export class RoleService {
  // В реальном приложении это должно быть API endpoint
  // Пока используем статический список
  getRoles(): Role[] {
    return [
      { id: 1, name: 'USER' },
      { id: 2, name: 'OWNER' },
      { id: 3, name: 'ADMIN' }
    ];
  }
}
