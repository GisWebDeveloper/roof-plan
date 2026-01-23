import { Injectable, inject } from "@angular/core";
import { ToastrService, IndividualConfig } from "ngx-toastr";

export type NotificationType = "success" | "error" | "warning" | "info";

export interface Notification {
  message: string;
  type: NotificationType;
  timestamp: Date;
  duration?: number;
  dismissible?: boolean;
}

export interface NotificationOptions {
  duration?: number;
  dismissible?: boolean;
  title?: string;
}

@Injectable({
  providedIn: "root",
})
export class NotificationService {
  private readonly toastr = inject(ToastrService);

  private readonly defaultDuration = 5000;
  private readonly defaultDismissible = true;

  private createToastOptions(options?: NotificationOptions): Partial<IndividualConfig> {
    return {
      timeOut: options?.duration ?? this.defaultDuration,
      closeButton: options?.dismissible ?? this.defaultDismissible,
      tapToDismiss: options?.dismissible ?? this.defaultDismissible,
    };
  }

  showNotify(
    message: string,
    type: NotificationType = "info",
    options?: NotificationOptions,
  ): void {
    const toastOptions = this.createToastOptions(options);
    const title = options?.title ?? "";

    const toastMethods = {
      success: () => this.toastr.success(message, title, toastOptions),
      error: () => this.toastr.error(message, title, toastOptions),
      warning: () => this.toastr.warning(message, title, toastOptions),
      info: () => this.toastr.info(message, title, toastOptions),
    } as const;

    toastMethods[type]();
  }

  success(message: string, options?: NotificationOptions): void {
    this.showNotify(message, "success", options);
  }

  error(message: string, options?: NotificationOptions): void {
    this.showNotify(message, "error", options);
  }

  warning(message: string, options?: NotificationOptions): void {
    this.showNotify(message, "warning", options);
  }

  info(message: string, options?: NotificationOptions): void {
    this.showNotify(message, "info", options);
  }
}
