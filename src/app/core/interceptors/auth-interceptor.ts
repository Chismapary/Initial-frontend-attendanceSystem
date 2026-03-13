import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth-service';
import { catchError, filter, switchMap, take, throwError } from 'rxjs';
import { API_ENDPOINTS } from '../constants/api-constants';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const token = authService.getToken();

  // 1. Usar las constantes en lugar de "Magic Strings"
  if (req.url.includes(API_ENDPOINTS.AUTH.LOGIN) || req.url.includes(API_ENDPOINTS.AUTH.REFRESH)) {
    return next(req);
  }

  let authReq = req;
  if (token) {
    authReq = req.clone({
      setHeaders: { Authorization: `Bearer ${token}` },
    });
  }

  return next(authReq).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status === 401) {
        if (!authService.isRefreshing) {
          authService.isRefreshing = true;
          authService.refreshTokenSubject.next(null);

          return authService.refreshToken().pipe(
            switchMap((newToken) => {
              authService.isRefreshing = false;
              authService.refreshTokenSubject.next(newToken.accessToken);

              const retryReq = req.clone({
                setHeaders: { Authorization: `Bearer ${newToken.accessToken}` },
              });
              return next(retryReq);
            }),
            catchError((err) => {
              authService.isRefreshing = false;
              authService.logout();
              return throwError(() => err);
            }),
          );
        } else {
          // Escenario B: Esperar a que el token se refresque
          return authService.refreshTokenSubject.pipe(
            filter((newToken) => newToken !== null),
            take(1),
            switchMap((newToken) => {
              const retryReq = req.clone({
                setHeaders: { Authorization: `Bearer ${newToken}` },
              });
              return next(retryReq);
            }),
          );
        }
      }
      return throwError(() => error);
    }),
  );
};
