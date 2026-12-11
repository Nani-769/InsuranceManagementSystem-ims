import { inject } from '@angular/core';
import { HttpClient, HttpInterceptorFn } from '@angular/common/http';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, map, of, tap, throwError } from 'rxjs';

export const API = 'https://insurancemanagementsystem-ims-1.onrender.com/api';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);
  const token = localStorage.getItem('token');
  const request = token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;
  return next(request).pipe(catchError((err) => {
    if (err.status === 401) { localStorage.removeItem('token'); router.navigate(['/login']); }
    return throwError(() => err);
  }));
};
let access: { role: string; permissions: string[] } = { role: '', permissions: [] };
export const can = (permission: string) => access.permissions.includes(permission);
// permissions are re-read on every navigation, so configuration changes apply without logging in again
export const authGuard: CanActivateFn = (route) => {
  const router = inject(Router);
  if (!localStorage.getItem('token')) return router.createUrlTree(['/login']);
  return inject(HttpClient).get<typeof access>(`${API}/me`).pipe(
    tap((me) => access = me),
    map(() => !route.data['perm'] || can(route.data['perm']) || router.createUrlTree(['/denied'])),
    catchError(() => of(router.createUrlTree(['/login']))));
};

// UI-only hint (the API enforces permissions): login info stored in the login token
export const user = (): { email?: string; role?: string } => {
  try { return JSON.parse(atob((localStorage.getItem('token') ?? '').split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))); }
  catch { return {}; }
};
export const role = (): string => access.role;
