import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, tap } from 'rxjs';
import * as CryptoJS from 'crypto-js';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  constructor(private http: HttpClient) {}

  private readonly TEMP_SECRET_KEY = "secret key for attendance system"

  private saveData(key: string, value: string) {
    const encrypted = CryptoJS.AES.encrypt(value, this.TEMP_SECRET_KEY).toString();
    localStorage.setItem(key, encrypted);
  }

  private getData(key: string): string | null {
    const data = localStorage.getItem(key);
    if (!data) return null;

    try {
      const bytes = CryptoJS.AES.decrypt(data, this.TEMP_SECRET_KEY);
      return bytes.toString(CryptoJS.enc.Utf8);
    } catch (e) {
      console.error('Error decrypting data');
      return null;
    }
  }

  isAuthenticated(): boolean {
    return !!localStorage.getItem('token'); 
  }

  setRefreshToken(refreshToken: string) {
    this.saveData('refreshToken', refreshToken);
  }

  setToken(token: string) {
    this.saveData('token', token);
  }

  getToken(): string | null {
    return this.getData('token');
  }

  logout() {
    localStorage.clear();
  }

  refreshToken(): Observable<any> {
    const refreshToken = this.getData('refreshToken');
    return this.http.post('https://api/auth/refresh', { refreshToken }).pipe(
      tap((response: any) => {
        localStorage.setItem('token', response.data.token);
      })
    );
  }

  saveObjectUser(user: any) {
    const userString = JSON.stringify(user);    
    const encrypted = CryptoJS.AES.encrypt(userString, this.TEMP_SECRET_KEY).toString();    
    localStorage.setItem('user_data', encrypted);
  }

  getObjectUser(): any | null {
    const encryptedData = localStorage.getItem('user_data');
    if (!encryptedData) return null;

    try {
      const bytes = CryptoJS.AES.decrypt(encryptedData, this.TEMP_SECRET_KEY);
      const decryptedString = bytes.toString(CryptoJS.enc.Utf8);
      return JSON.parse(decryptedString);
    } catch (e) {
      console.error('Error retrieving user object: ', e);
      return null;
    }
  }
}
