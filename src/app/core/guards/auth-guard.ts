import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth-service';

export const authGuard: CanActivateFn = (route, state) => {
  const router = inject(Router);
  const authService = inject(AuthService);

  if (!authService.hasToken()) {
    router.navigate(['/login'], {
      queryParams: {
        returnUrl: state.url,
      },
    });
    return false;
  }

  const allowedRoles = route.data?.['roles'] as string[] | undefined;
  if (allowedRoles?.length) {
    const currentRole = authService.getUserRole();
    const hasAllowedRole =
      !!currentRole && allowedRoles.map((role) => role.toLowerCase()).includes(currentRole);

    if (!hasAllowedRole) {
      router.navigate(['/check-in']);
      return false;
    }
  }

  return true;
};
