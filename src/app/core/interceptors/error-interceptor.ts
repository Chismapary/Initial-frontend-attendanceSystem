import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { NotificationService } from '../services/notification-service';
import { AuthService } from '../services/auth-service';
import { API_ENDPOINTS } from '../constants/api-constants';

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);
  const notification = inject(NotificationService);
  const auth = inject(AuthService);

  return next(req).pipe(
    catchError((error) => {
      const backendMessage =
        error?.error?.message ||
        error?.error?.detail ||
        error?.message ||
        'An unexpected error occurred.';

      const isLoginRequest = req.url.includes(API_ENDPOINTS.AUTH.LOGIN);
      const isRefreshRequest = req.url.includes(API_ENDPOINTS.AUTH.REFRESH);

      switch (error.status) {
        case 401:
          if (isLoginRequest) {
            notification.error(backendMessage || 'Invalid username or password.');
          } else if (isRefreshRequest) {
            auth.logout();
            router.navigate(['/login']);
            notification.error('Your session has expired. Please log in again.');
          }
          // Nota: El 401 general se ignora aquí para que el authInterceptor lo capture e intente el refresh.
          break;

        case 403:
          notification.error(
            backendMessage || 'You do not have permission to perform this action.',
          );
          break;

        case 404:
          notification.error(backendMessage || 'Resource not found.');
          break;

        case 0:
          notification.error('Cannot connect to the server.');
          break;

        case 400:
          notification.warn(backendMessage || 'Invalid request.');
          break;

        default:
          notification.error(backendMessage);
          break;
      }

      return throwError(() => error);
    }),
  );
};
