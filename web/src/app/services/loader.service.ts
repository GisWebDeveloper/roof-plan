import { Injectable, signal } from '@angular/core';

/**
 * Global loader overlay service.
 * Use show() / hide() for manual control, or withLoader() to wrap async work.
 */
@Injectable({ providedIn: 'root' })
export class LoaderService {
  readonly isLoading = signal(false);

  show(): void {
    this.isLoading.set(true);
  }

  hide(): void {
    this.isLoading.set(false);
  }

  /**
   * Runs async work with loader shown. Hides on resolve or reject.
   */
  async withLoader<T>(fn: () => Promise<T>): Promise<T> {
    this.show();
    try {
      return await fn();
    } finally {
      this.hide();
    }
  }
}
