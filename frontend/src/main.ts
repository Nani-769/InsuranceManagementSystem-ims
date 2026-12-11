import { Component, inject } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { Router, RouterLink, RouterLinkActive, RouterOutlet, Routes, provideRouter } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { providePrimeNG } from 'primeng/config';
import { MessageService } from 'primeng/api';
import { ToastModule } from 'primeng/toast';
import { ButtonModule } from 'primeng/button';
import { AvatarModule } from 'primeng/avatar';
import Aura from '@primeng/themes/aura';
import { definePreset } from '@primeng/themes';
import { authGuard, authInterceptor, can, role, user } from './app/core/api';
import { LoginComponent } from './app/features/login';
import { DashboardComponent } from './app/features/dashboard';
import { RecordsComponent } from './app/features/records';
import { ReportsComponent } from './app/features/reports';
import { DetailComponent } from './app/features/detail';
import { UsersComponent } from './app/features/users';
import { AccessComponent, DeniedComponent } from './app/features/access';
import { DialogComponent } from './app/core/dialog';
import { pages } from './app/features/records.config';

const routes: Routes = [
  { path: 'login', component: LoginComponent },
  { path: '', canActivate: [authGuard], component: DashboardComponent, data: { perm: 'dashboard.view' } },
  ...pages.map((p) => ({ path: p.name, component: RecordsComponent, canActivate: [authGuard], data: { ...p, perm: `${p.name}.view` } })),
  ...pages.map((p) => ({ path: `${p.name}/:id`, component: DetailComponent, canActivate: [authGuard], data: { ...p, perm: `${p.name}.view` } })),
  { path: 'reports', component: ReportsComponent, canActivate: [authGuard], data: { perm: 'reports.view' } },
  { path: 'users', component: UsersComponent, canActivate: [authGuard], data: { perm: 'users.manage' } },
  { path: 'access', component: AccessComponent, canActivate: [authGuard], data: { perm: 'roles.manage' } },
  { path: 'denied', component: DeniedComponent, canActivate: [authGuard] },
  { path: '**', redirectTo: '' }
];

const ICONS: Record<string, string> = {
  dashboard: 'M3 3h7v7H3z M14 3h7v7h-7z M14 14h7v7h-7z M3 14h7v7H3z',
  customers: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M22 21v-2a4 4 0 0 0-3-3.87 M16 3.13a4 4 0 0 1 0 7.75',
  policies: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z M9 12l2 2 4-4',
  claims: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z M14 2v6h6 M16 13H8 M16 17H8 M10 9H8',
  payments: 'M2 5h20v14H2z M2 10h20 M6 15h4',
  reports: 'M18 20V10 M12 20V4 M6 20v-6',
  access: 'M5 11h14v10H5z M8 11V7a4 4 0 0 1 8 0v4',
  users: 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2 M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  logout: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4 M16 17l5-5-5-5 M21 12H9',
  collapse: 'M15 18l-6-6 6-6'
};

@Component({ selector: 'app-root', standalone: true, imports: [RouterOutlet, RouterLink, RouterLinkActive, DialogComponent, ToastModule, ButtonModule, AvatarModule], template: `
@if (router.url !== '/login') {
<div class="shell">
  <header class="topbar">
    <a class="brand" routerLink="/"><svg class="logo" viewBox="0 0 32 32" aria-hidden="true"><path d="M16 2l11 4v9c0 7-5 12-11 15C10 27 5 22 5 15V6z" fill="#12467a"/><path d="M11 16l4 4 7-8" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Insurance<small>Management</small></span></a>
    <div class="who"><p-avatar [label]="initial" shape="circle" [style]="{ background: '#e3eefb', color: '#12467a', fontWeight: 700 }" /><span class="info"><strong>{{ name }}</strong><small>{{ roleLabel }}</small></span>
      <p-button class="logout" label="Log out" icon="pi pi-sign-out" severity="secondary" [outlined]="true" size="small" (onClick)="logout()" /></div>
  </header>
  <div class="body">
    <nav [class.collapsed]="collapsed">
      <button class="toggle" (click)="collapsed = !collapsed" title="Collapse menu" aria-label="Collapse menu"><svg class="ico" viewBox="0 0 24 24"><path [attr.d]="icons['collapse']"/></svg><span>Menu</span></button>
      @if (can('dashboard.view')) { <a routerLink="/" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }" title="Dashboard"><i class="tile t-dashboard"><svg class="ico" viewBox="0 0 24 24"><path [attr.d]="icons['dashboard']"/></svg></i><span>Dashboard</span></a> }
      @for (p of pages; track p.name) { @if (can(p.name + '.view')) { <a [routerLink]="p.name" routerLinkActive="active" [title]="p.title"><i class="tile t-{{ p.name }}"><svg class="ico" viewBox="0 0 24 24"><path [attr.d]="icons[p.name]"/></svg></i><span>{{ p.title }}</span></a> } }
      @if (can('reports.view')) { <a routerLink="reports" routerLinkActive="active" title="Reports"><i class="tile t-reports"><svg class="ico" viewBox="0 0 24 24"><path [attr.d]="icons['reports']"/></svg></i><span>Reports</span></a> }
      @if (can('users.manage')) { <a routerLink="users" routerLinkActive="active" title="Users"><i class="tile t-users"><svg class="ico" viewBox="0 0 24 24"><path [attr.d]="icons['users']"/></svg></i><span>Users</span></a> }
      @if (can('roles.manage')) { <a routerLink="access" routerLinkActive="active" title="Access control"><i class="tile t-users"><svg class="ico" viewBox="0 0 24 24"><path [attr.d]="icons['access']"/></svg></i><span>Access control</span></a> }
    </nav>
    <main><router-outlet /></main>
  </div>
</div>
} @else { <router-outlet /> }
<p-toast position="top-right" />
<app-dialog />` })
class AppComponent {
  router = inject(Router); pages = pages; icons = ICONS; collapsed = false;
  can = can;
  get email() { return user().email ?? ''; }
  get name() { return this.email.split('@')[0] || 'User'; }
  get initial() { return this.name.charAt(0).toUpperCase(); }
  get roleLabel() { return role() === 'admin' ? 'Administrator' : role(); }
  logout() { localStorage.removeItem('token'); this.router.navigate(['/login']); }
}
const Blue = definePreset(Aura, { semantic: { primary: {
  50: '{blue.50}', 100: '{blue.100}', 200: '{blue.200}', 300: '{blue.300}', 400: '{blue.400}', 500: '{blue.500}',
  600: '{blue.600}', 700: '{blue.700}', 800: '{blue.800}', 900: '{blue.900}', 950: '{blue.950}' } } });

bootstrapApplication(AppComponent, { providers: [
  provideRouter(routes), provideHttpClient(withInterceptors([authInterceptor])), provideAnimationsAsync(), MessageService,
  providePrimeNG({ theme: { preset: Blue, options: { darkModeSelector: false } }, ripple: true })
] });
