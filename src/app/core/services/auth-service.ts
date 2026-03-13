import { Injectable, PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { BehaviorSubject, Observable, from, map, tap } from 'rxjs';
import { MockApiAuthService as ApiAuthService } from '../../api-mocks/services/mock-api-auth.service';
import { LoginPayload } from '../../api-mocks/models/login-payload';
import { TokenResponseDto } from '../../api-mocks/models/token-response-dto';
import { UserInfoDto } from '../../api-mocks/models/user-info-dto';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly tokenKey = 'auth_token';
  private readonly refreshTokenKey = 'auth_refresh_token';
  private readonly userKey = 'auth_user';

  // Inyectamos PLATFORM_ID para que sea seguro usar en SSR
  private platformId = inject(PLATFORM_ID);
  private apiAuthService = inject(ApiAuthService);

  private _isAuthenticated$ = new BehaviorSubject<boolean>(this.hasToken());
  private _user$ = new BehaviorSubject<UserInfoDto | null>(this.getStoredUser());

  // Estado del Refresh Token (Movido desde el interceptor)
  public isRefreshing = false;
  public refreshTokenSubject = new BehaviorSubject<string | null>(null);

  login(payload: LoginPayload): Observable<TokenResponseDto> {
    return from(this.apiAuthService.apiAuthLoginPost$Json({ body: payload })).pipe(
      map((response) => {
        if (!response.success || !response.data?.accessToken) {
          throw new Error('Invalid credentials');
        }
        return response.data;
      }),
      tap((authData) => this.saveSession(authData)),
    );
  }

  refreshToken(): Observable<TokenResponseDto> {
    const refreshToken = this.getRefreshToken();
    if (!refreshToken) {
      throw new Error('No refresh token available');
    }

    return from(this.apiAuthService.apiAuthRefreshPost$Json({ body: { refreshToken } })).pipe(
      map((response) => {
        if (!response.success || !response.data?.accessToken) {
          throw new Error('Failed to refresh token');
        }
        return response.data;
      }),
      tap((authData) => this.saveSession(authData)),
    );
  }

  logout(): void {
    if (isPlatformBrowser(this.platformId)) {
      localStorage.removeItem(this.tokenKey);
      localStorage.removeItem(this.refreshTokenKey);
      localStorage.removeItem(this.userKey);
    }
    this._isAuthenticated$.next(false);
    this._user$.next(null);
  }

  getToken(): string | null {
    if (!isPlatformBrowser(this.platformId)) return null;
    return localStorage.getItem(this.tokenKey);
  }

  getRefreshToken(): string | null {
    if (!isPlatformBrowser(this.platformId)) return null;
    return localStorage.getItem(this.refreshTokenKey);
  }

  hasToken(): boolean {
    return !!this.getToken();
  }

  getUserRole(): string | null {
    return this._user$.value?.role?.toLowerCase() ?? null;
  }

  private saveSession(authData: TokenResponseDto): void {
    if (isPlatformBrowser(this.platformId)) {
      localStorage.setItem(this.tokenKey, authData.accessToken);
      if (authData.refreshToken) {
        localStorage.setItem(this.refreshTokenKey, authData.refreshToken);
      }
      if (authData.user) {
        localStorage.setItem(this.userKey, JSON.stringify(authData.user));
        this._user$.next(authData.user);
      }
    }
    this._isAuthenticated$.next(true);
  }

  private getStoredUser(): UserInfoDto | null {
    if (!isPlatformBrowser(this.platformId)) return null;
    const storedUser = localStorage.getItem(this.userKey);
    if (!storedUser) return null;
    try {
      return JSON.parse(storedUser) as UserInfoDto;
    } catch {
      localStorage.removeItem(this.userKey);
      return null;
    }
  }
}
