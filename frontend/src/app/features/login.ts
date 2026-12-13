import { Component, inject } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { CheckboxModule } from 'primeng/checkbox';
import { IconFieldModule } from 'primeng/iconfield';
import { InputIconModule } from 'primeng/inputicon';
import { InputTextModule } from 'primeng/inputtext';
import { MessageModule } from 'primeng/message';
import { PasswordModule } from 'primeng/password';
import { API } from '../core/api';

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, FormsModule, ButtonModule, CheckboxModule, IconFieldModule, InputIconModule, InputTextModule, MessageModule, PasswordModule],
  styles: [`
    :host { display: block; }
    .page { min-height: 100vh; min-height: 100dvh; display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr); gap: 16px; padding: 12px; background: #f5f7fc; box-sizing: border-box; }
    .hero { position: relative; overflow: hidden; border-radius: 24px; color: #fff; padding: clamp(24px, 4vw, 56px); display: flex; flex-direction: column; gap: 22px;
      background: radial-gradient(900px 500px at 85% 0%, #86f03b 0%, transparent 60%), radial-gradient(700px 500px at 0% 100%, #7a0b8a 0%, transparent 65%), linear-gradient(160deg, #1dd8cb33, #1e3a8a); }
    .hero::before, .hero::after { content: ''; position: absolute; border-radius: 50%; border: 1px solid rgba(255,255,255,.14); pointer-events: none; }
    .hero::before { width: 520px; height: 520px; right: -170px; bottom: -190px; }
    .hero::after { width: 320px; height: 320px; right: -60px; bottom: -80px; background: rgba(255,255,255,.04); }
    .hero > * { position: relative; z-index: 1; }
    .brand { display: inline-flex; align-items: center; gap: 10px; align-self: flex-start; background: #fff; color: #12306e; padding: 10px 16px; border-radius: 14px; font-weight: 800; font-size: 18px; box-shadow: 0 8px 24px rgba(0,0,0,.18); }
    .brand svg { width: 26px; height: 26px; }
    .pill { align-self: flex-start; background: #fff; color: #1e3a8a; font-weight: 700; font-size: 13px; padding: 8px 16px; border-radius: 999px; }
    h1 { margin: 0; font-size: clamp(28px, 4vw, 46px); line-height: 1.1; font-weight: 800; letter-spacing: -.02em; max-width: 14em; }
    .lead { margin: 0; max-width: 34em; font-size: clamp(14px, 1.4vw, 16px); line-height: 1.55; color: rgba(255,255,255,.88); }
    .points { list-style: none; margin: 8px 0 0; padding: 0; display: grid; gap: 14px; }
    .points li { display: flex; gap: 14px; align-items: center; }
    .points .ico { flex: none; width: 44px; height: 44px; border-radius: 12px; display: grid; place-items: center; background: rgba(255,255,255,.14); border: 1px solid rgba(255,255,255,.22); }
    .points svg { width: 22px; height: 22px; }
    .points strong { display: block; font-size: 15px; }
    .points span.sub { font-size: 13px; color: rgba(255,255,255,.8); }
    .copy { margin-top: auto; font-size: 12px; color: rgba(255,255,255,.7); }

    .side { position: relative; z-index: 2; display: flex; flex-direction: column; justify-content: center; align-items: center; padding: 16px; }
    .card { width: 100%; max-width: 460px; background: #fff; border: 1px solid #e6eaf3;  padding: clamp(24px, 4vw, 36px); box-shadow: 0 20px 50px rgba(30,58,138,.08); }
    .card h2 { margin: 0 0 6px; font-size: clamp(26px, 3vw, 32px); font-weight: 800; color: #0f172a; letter-spacing: -.02em; }
    .card .sub { margin: 0 0 24px; color: #64748b; font-size: 14px; line-height: 1.5; }
    .field { display: block; margin: 0 0 18px; }
    .field .label { display: block; margin-bottom: 8px; font-size: 13px; font-weight: 700; color: #1e293b; }
    :host ::ng-deep .full, :host ::ng-deep p-iconfield, :host ::ng-deep p-password, :host ::ng-deep .p-password { width: 100%; display: block; }
    :host ::ng-deep .field input.p-inputtext { height: 50px; font-size: 15px; border-radius: 12px; }
    :host ::ng-deep .submit.p-button { height: 52px; border-radius: 14px; font-weight: 700; }
    .field > span.label { display: block; margin-bottom: 8px; font-size: 13px; font-weight: 700; color: #1e293b; }
    .box { position: relative; display: flex; align-items: center; }
    .box > svg.lead-ico { position: absolute; left: 14px; width: 18px; height: 18px; color: #64748b; pointer-events: none; }
    .box input { width: 100%; box-sizing: border-box; margin: 0; height: 50px; padding: 0 46px 0 44px; font: inherit; font-size: 15px; color: #0f172a; background: #fff; border: 1px solid #cbd5e1; border-radius: 12px; transition: border-color .15s, box-shadow .15s; }
    .box input::placeholder { color: #94a3b8; }
    .box input:focus { outline: none; border-color: #2563eb; box-shadow: 0 0 0 4px rgba(37,99,235,.15); }
    .box input.bad { border-color: #dc2626; }
    .eye { position: absolute; right: 6px; width: 38px; height: 38px; margin: 0; padding: 0; display: grid; place-items: center; background: transparent; border: 0; border-radius: 10px; color: #64748b; cursor: pointer; }
    .eye:hover { background: #f1f5f9; color: #0f172a; }
    .eye svg { width: 20px; height: 20px; }
    .msg { margin: 6px 2px 0; font-size: 12.5px; color: #b91c1c; }
    .row { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px 16px; margin: 2px 0 22px; font-size: 13.5px; }
    .remember { display: inline-flex; align-items: center; gap: 10px; margin: 0; color: #1e293b; cursor: pointer; }
    .remember input { width: 18px; height: 18px; margin: 0; padding: 0; accent-color: #1e40af; }
    .link { margin: 0; padding: 4px 2px; background: none; border: 0; color: #475569; font: inherit; cursor: pointer; text-decoration: underline; text-underline-offset: 3px; }
    .link:hover { color: #1e40af; }
    .help { margin: -10px 0 18px; padding: 12px 14px; background: #eff6ff; border: 1px solid #dbeafe; border-radius: 12px; color: #1e3a8a; font-size: 13px; line-height: 1.5; }
    .submit { width: 100%; height: 52px; margin: 0; display: inline-flex; align-items: center; justify-content: center; gap: 10px; background: #1e3a8a; color: #fff; border: 0; border-radius: 14px; font: inherit; font-size: 16px; font-weight: 700; cursor: pointer; box-shadow: 0 10px 24px rgba(30,58,138,.28); transition: background .15s, transform .1s, box-shadow .15s; }
    .submit:hover:not(:disabled) { background: #1e40af; }
    .submit:active:not(:disabled) { transform: translateY(1px); }
    .submit:disabled { opacity: .6; cursor: not-allowed; box-shadow: none; }
    .submit svg { width: 20px; height: 20px; }
    .spin { width: 18px; height: 18px; border: 2px solid rgba(255,255,255,.4); border-top-color: #fff; border-radius: 50%; animation: spin .8s linear infinite; }
    @keyframes spin { to { transform: rotate(360deg); } }
    .alert { margin: 16px 0 0; padding: 12px 14px; background: #fef2f2; border: 1px solid #fecaca; border-radius: 12px; color: #991b1b; font-size: 13.5px; line-height: 1.45; }
    .foot { margin: 18px 4px 0; max-width: 460px; width: 100%; font-size: 12.5px; color: #64748b; text-align: center; }
    button:focus-visible, .remember input:focus-visible { outline: 3px solid #93c5fd; outline-offset: 2px; }

    @media (max-width: 900px) {
      .page { grid-template-columns: 1fr; grid-template-rows: auto 1fr; gap: 0; padding: 0; background: #fff; }
      .hero { border-radius: 0 0 28px 28px; padding: 22px 20px 64px; gap: 14px; }
      .hero::before, .hero::after, .pill, .points, .copy { display: none; }
      h1 { font-size: 26px; }
      .lead { font-size: 14px; }
      .side { padding: 0 16px 24px; margin-top: -44px; background: transparent; }
      .card { box-shadow: 0 16px 40px rgba(30,58,138,.16); }
      .foot { color: #64748b; }
    }
    @media (max-width: 380px) { .card { padding: 20px 16px; border-radius: 20px; } .row { flex-direction: column; align-items: flex-start; } }
    @media (prefers-reduced-motion: reduce) { * { transition: none !important; animation-duration: 1.6s !important; } }
  `],
  template: `
<div class="page">
  <section class="hero" aria-label="About this app">
    <div class="brand">
      <svg viewBox="0 0 24 24" fill="none" stroke="#bfe43a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l7 3v5c0 4.5-3 8.2-7 10-4-1.8-7-5.5-7-10V6l7-3z"/><path d="M9 12l2.2 2.2L15.5 10" /></svg>
      Insurance Management
    </div>
    <span class="pill">Made for your insurance team</span>
    <h1>Look after your customers. We'll look after the paperwork.</h1>
    <p class="lead">Policies, claims and premium payments, all in one calm place, so you spend less time searching and more time helping people when they need you most.</p>
    <ul class="points">
      <li><span class="ico"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><path d="M16 5.5a3 3 0 010 5.8M18 14.4c1.8.7 3 2.5 3 4.6"/></svg></span>
        <div><strong>Every customer in one place</strong><span class="sub">Policies, claims and payments side by side</span></div></li>
      <li><span class="ico"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 3h8l4 4v14H7z"/><path d="M15 3v4h4M10 12h6M10 16h6"/></svg></span>
        <div><strong>Claims without the chase</strong><span class="sub">Clear status, clear history, clear next step</span></div></li>
      <li><span class="ico"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l7 3v5c0 4.5-3 8.2-7 10-4-1.8-7-5.5-7-10V6l7-3z"/></svg></span>
        <div><strong>Safe by design</strong><span class="sub">Role-based access, so people see only what they should</span></div></li>
    </ul>
    <div class="copy">© 2026 Insurance Management. All rights reserved.</div>
  </section>

  <section class="side">
    <div class="card">
      <h2> welcome </h2>
 

      <form [formGroup]="form" (ngSubmit)="login()" novalidate>
        <div class="field"><label class="label" for="email">Email address</label>
          <p-iconfield><p-inputicon styleClass="pi pi-envelope" />
            <input pInputText id="email" formControlName="email" type="email" inputmode="email" autocomplete="username" placeholder="your@gmail.com" class="full"
                   [class.ng-invalid]="shown('email')" [class.ng-dirty]="shown('email')" [attr.aria-invalid]="shown('email')" autofocus>
          </p-iconfield>
          @if (shown('email')) { <p class="msg">Please enter your email address, like name&#64;company.com</p> }
        </div>

        <div class="field"><label class="label" for="password">Password</label>
          <p-password inputId="password" formControlName="password" [feedback]="false" [toggleMask]="true" autocomplete="current-password" placeholder="Enter password"
                      styleClass="full" inputStyleClass="full" [style]="{ width: '100%' }" [class.ng-invalid]="shown('password')" [class.ng-dirty]="shown('password')" />
          @if (shown('password')) { <p class="msg">Please enter your password</p> }
        </div>

  
        <p-button type="submit" [label]="loading ? 'Signing you in…' : 'Sign in'" [icon]="loading ? 'pi pi-spin pi-spinner' : 'pi pi-arrow-right'" iconPos="right" [disabled]="loading" styleClass="submit" size="large" [style]="{ width: '100%' }" />
        <div aria-live="polite">@if (error) { <p-message severity="error" [text]="error" styleClass="alert" [style]="{ marginTop: '16px', width: '100%' }" /> }</div>
      </form>
    </div>
   
  </section>
</div>`
})
export class LoginComponent {
  private http = inject(HttpClient);
  private router = inject(Router);
  form = inject(FormBuilder).group({ email: ['', [Validators.required, Validators.email]], password: ['', Validators.required] });
  loading = false; error = ''; visible = false; forgot = false; submitted = false;
  remember = !!localStorage.getItem('rememberEmail');
  greeting = (() => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; })();

  constructor() {
    const saved = localStorage.getItem('rememberEmail');
    if (saved) this.form.controls.email.setValue(saved);
  }
  // show a field message after the person has left the field or tried to submit
  shown(name: 'email' | 'password') { const c = this.form.controls[name]; return c.invalid && (c.touched || this.submitted); }

  login() {
    this.submitted = true; this.error = '';
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.loading = true;
    this.http.post<{ token: string }>(`${API}/login`, this.form.value).subscribe({
      next: ({ token }) => {
        localStorage.setItem('token', token);
        if (this.remember) localStorage.setItem('rememberEmail', this.form.value.email ?? '');
        else localStorage.removeItem('rememberEmail');
        this.router.navigate(['/']);
      },
      error: (e) => {
        this.error = e.status === 401 ? "Hmm, that email and password don't match. Please check them and try again."
          : e.status === 0 ? "We can't reach the server right now. Please check your connection and try again."
          : (e.error?.message ?? 'Something went wrong. Please try again.');
        this.loading = false;
      }
    });
  }
}
      // <div class="row">
      //     <label class="remember"><p-checkbox [(ngModel)]="remember" [ngModelOptions]="{ standalone: true }" [binary]="true" inputId="remember" /> <span>Remember me</span></label>
      //     <button type="button" class="link" (click)="forgot = !forgot" [attr.aria-expanded]="forgot">Forgot password?</button>
      //   </div>
      //   @if (forgot) { <p class="help">No worries, it happens. Ask your administrator to reset it for you from the <strong>Users</strong> screen, then sign in with the new password.</p> }
// .card { width: 100%; max-width: 460px; background: #fff; border: 1px solid #e6eaf3; border-radius: 24px; padding: clamp(24px, 4vw, 36px); box-shadow: 0 20px 50px rgba(30,58,138,.08); }
//border-radius: 24px;