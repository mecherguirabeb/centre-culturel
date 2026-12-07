import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { BehaviorSubject, Observable, of, throwError, timer } from 'rxjs';
import { catchError, map, retry, switchMap, tap } from 'rxjs/operators';
import { API_URL } from '../api-url';

const MEMBERS_CACHE_KEY = 'dose_site_members_cache_v1';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private currentUserSubject: BehaviorSubject<any>;
  public currentUser$: Observable<any>;
  private isAuthenticatedSubject = new BehaviorSubject<boolean>(Boolean(localStorage.getItem('token')));
  private sessionExpiredSubject = new BehaviorSubject<boolean>(false);

  readonly isAuthenticated$ = this.isAuthenticatedSubject.asObservable();
  readonly sessionExpired$ = this.sessionExpiredSubject.asObservable();

  private expiryTimer: ReturnType<typeof setTimeout> | null = null;
  private warmupPromise: Promise<boolean> | null = null;
  private lastWarmupAt = 0;

  constructor(private http: HttpClient) {
    const storedUser = localStorage.getItem('currentUser');
    this.currentUserSubject = new BehaviorSubject<any>(storedUser ? JSON.parse(storedUser) : null);
    this.currentUser$ = this.currentUserSubject.asObservable();

    if (localStorage.getItem('token')) {
      this.armExpiryTimer();
    }
  }

  public get currentUserValue(): any {
    return this.currentUserSubject.value;
  }

  public get isAuthenticated(): boolean {
    return this.isAuthenticatedSubject.value;
  }

  /** Réveille le backend Render en arrière-plan dès qu'une page s'ouvre. */
  warmUp(force = false): Promise<boolean> {
    if (typeof window === 'undefined') {
      return Promise.resolve(true);
    }

    const now = Date.now();
    if (!force && this.warmupPromise && now - this.lastWarmupAt < 60_000) {
      return this.warmupPromise;
    }

    const initialPromise = !force && (window as any).__apiWarmup as Promise<boolean> | undefined;
    if (initialPromise && now - this.lastWarmupAt < 60_000) {
      this.lastWarmupAt = now;
      this.warmupPromise = initialPromise.then((ok) => {
        if (ok) return true;
        return this.pingHealth();
      });
      return this.warmupPromise;
    }

    this.lastWarmupAt = now;
    this.warmupPromise = this.pingHealth();
    return this.warmupPromise;
  }

  private async pingHealth(): Promise<boolean> {
    try {
      const response = await fetch(`${API_URL}/health`, {
        method: 'GET',
        mode: 'cors',
        cache: 'no-store',
      });
      return response.ok;
    } catch {
      return false;
    }
  }

  login(username: string, password: string) {
    return this.http.post<any>(`${API_URL}/auth/login`, { username, password }).pipe(
      retry({
        count: 4,
        delay: (error: unknown) => {
          if (
            error instanceof HttpErrorResponse &&
            (error.status === 0 || error.status === 502 || error.status === 503 || error.status === 504)
          ) {
            return timer(3000);
          }
          return throwError(() => error);
        },
      }),
      this.withToken(),
      tap((response) => this.applySession(response)),
      catchError((error) => {
        this.clearSession();
        throw error;
      })
    );
  }

  loginLocal(username: string, password: string) {
    return this.http.post<any>(`${API_URL}/auth/login/local`, { username, password }).pipe(
      this.withToken(),
      tap((response) => this.applySession(response))
    );
  }

  clearSession() {
    this.clearExpiryTimer();
    localStorage.removeItem('currentUser');
    localStorage.removeItem('token');
    localStorage.removeItem(MEMBERS_CACHE_KEY);
    this.currentUserSubject.next(null);
    this.isAuthenticatedSubject.next(false);
    this.sessionExpiredSubject.next(false);
  }

  /** Appelé quand le serveur refuse le token : on déconnecte et on prévient l’écran de connexion. */
  expireSession() {
    this.clearSession();
    this.isAuthenticatedSubject.next(false);
    this.sessionExpiredSubject.next(true);
  }

  /** Déconnexion proactive à l’heure d’expiration du token, sans attendre un appel 401. */
  private armExpiryTimer() {
    this.clearExpiryTimer();

    const payload = this.decodeJwt(localStorage.getItem('token') ?? '');
    const exp = Number(payload?.exp);
    if (!Number.isFinite(exp)) {
      return;
    }

    const delay = exp * 1000 - Date.now();
    if (delay <= 0) {
      this.expireSession();
      return;
    }

    this.expiryTimer = setTimeout(() => this.expireSession(), delay);
  }

  private clearExpiryTimer() {
    if (this.expiryTimer) {
      clearTimeout(this.expiryTimer);
      this.expiryTimer = null;
    }
  }

  isTokenExpired(): boolean {
    const token = localStorage.getItem('token');
    if (!token) {
      return false;
    }

    const payload = this.decodeJwt(token);
    const exp = Number(payload?.exp);
    if (!Number.isFinite(exp)) {
      return false;
    }

    return exp * 1000 <= Date.now();
  }

  logout() {
    return this.http.post(`${API_URL}/auth/logout`, {}).pipe(
      map(() => this.clearSession())
    );
  }

  checkAuth(): Observable<boolean> {
    if (this.isTokenExpired()) {
      this.expireSession();
      return of(false);
    }

    if (this.isAuthenticated) {
      return of(true);
    }

    if (!localStorage.getItem('token')) {
      return of(false);
    }

    return this.http.get<any>(`${API_URL}/auth/profile`).pipe(
      tap((user) => {
        localStorage.setItem('currentUser', JSON.stringify(user));
        this.currentUserSubject.next(user);
        this.isAuthenticatedSubject.next(true);
      }),
      map(() => true),
      catchError(() => {
        this.clearSession();
        return of(false);
      })
    );
  }

  private withToken() {
    return switchMap((response: any) =>
      response?.access_token
        ? of(response)
        : throwError(() => new Error(response?.message ?? 'Identifiants invalides'))
    );
  }

  private applySession(response: any) {
    localStorage.setItem('token', response.access_token);
    if (response.user) {
      localStorage.setItem('currentUser', JSON.stringify(response.user));
      this.currentUserSubject.next(response.user);
    }
    this.sessionExpiredSubject.next(false);
    this.isAuthenticatedSubject.next(true);
    this.armExpiryTimer();
  }

  private decodeJwt(token: string): any | null {
    const segment = token.split('.')[1];
    if (!segment) {
      return null;
    }

    try {
      return JSON.parse(atob(segment.replace(/-/g, '+').replace(/_/g, '/')));
    } catch {
      return null;
    }
  }
}
