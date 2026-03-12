import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth-service';
import { catchError, switchMap, throwError } from 'rxjs';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const token = authService.getToken();

  console.log('--- INTERCEPTOR LOG ---');
  console.log('URL de la petición:', req.url);
  console.log('Token obtenido del service:', token);

  //Almacenar token
  let authReq = req;
  if (token) {
    authReq = req.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`
      }
    });
  }

  //Enviar petición
  return next(authReq).pipe(
    catchError((error: HttpErrorResponse) => {
      //Token expirado
      if (error.status === 401) {
        return authService.refreshToken().pipe(
          switchMap((newToken: any) => {
            const retryReq = req.clone({
              setHeaders: {
                Authorization: `Bearer ${newToken.token}`
              }
            });
            return next(retryReq);
          }),
          catchError((err) => {
            authService.logout();
            return throwError(() => err);
          })
        );
      }
      return throwError(() => error);
    })
  );
};
