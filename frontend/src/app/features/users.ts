import { Component, OnInit, inject } from '@angular/core';
import { FormsModule, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { MessageService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { IconFieldModule } from 'primeng/iconfield';
import { InputIconModule } from 'primeng/inputicon';
import { InputTextModule } from 'primeng/inputtext';
import { MessageModule } from 'primeng/message';
import { PasswordModule } from 'primeng/password';
import { SelectModule } from 'primeng/select';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { TooltipModule } from 'primeng/tooltip';
import { API } from '../core/api';
import { DialogService } from '../core/dialog';

// Admin only (the API rejects everyone else): register and remove staff logins
@Component({ standalone: true, imports: [FormsModule, ReactiveFormsModule, ButtonModule, CardModule, IconFieldModule, InputIconModule, InputTextModule, MessageModule, PasswordModule, SelectModule, TableModule, TagModule, TooltipModule], template: `
<div class="page-head"><h2>Users</h2></div>
<p-card header="Register a new user" [style]="{ marginBottom: '16px' }">
  <form [formGroup]="form" (ngSubmit)="add()" novalidate>
    <div class="form-grid" style="grid-template-columns:repeat(auto-fit,minmax(220px,1fr))">
      <div><label for="u-email">Email <span class="req">*</span></label>
        <p-iconfield><p-inputicon styleClass="pi pi-envelope" /><input pInputText id="u-email" type="email" formControlName="email" placeholder="name@company.com" autocomplete="off"></p-iconfield>
        @if (bad('email')) { <small class="err">Enter a valid email address</small> }</div>
      <div><label for="u-pass">Password <span class="req">*</span></label>
        <p-password inputId="u-pass" formControlName="password" [toggleMask]="true" placeholder="Min 6 characters" styleClass="w-full" [style]="{ width: '100%' }" inputStyleClass="w-full" autocomplete="new-password" />
        @if (bad('password')) { <small class="err">Password must be at least 6 characters</small> }</div>
      <div><label for="u-role">Role <span class="req">*</span></label>
        <p-select inputId="u-role" formControlName="role" [options]="roles" /></div>
    </div>
    <div style="margin-top:16px"><p-button label="Register user" icon="pi pi-user-plus" type="submit" [loading]="saving" /></div>
    @if (error) { <p-message severity="error" [text]="error" [style]="{ marginTop: '12px' }" /> }
  </form>
</p-card>
<p-table [value]="users" styleClass="p-datatable-sm" [tableStyle]="{ 'min-width': '36rem' }">
  <ng-template pTemplate="header"><tr><th>Email</th><th>Role</th><th>Actions</th></tr></ng-template>
  <ng-template pTemplate="body" let-u><tr><td>{{ u.email }}</td><td><p-tag [value]="u.role" [severity]="u.role === 'admin' ? 'info' : 'secondary'" /></td>
    <td style="white-space:nowrap"><p-select [options]="roles" [ngModel]="u.role" [ngModelOptions]="{ standalone: true }" appendTo="body" (onChange)="change(u, $event.value)" />
      <p-button label="Reset password" icon="pi pi-key" [text]="true" severity="secondary" size="small" (onClick)="reset(u)" />
      <p-button icon="pi pi-trash" [text]="true" [rounded]="true" severity="danger" size="small" pTooltip="Delete" ariaLabel="Delete" (onClick)="remove(u)" /></td></tr></ng-template>
</p-table>` })
export class UsersComponent implements OnInit {
  private http = inject(HttpClient);
  private dialog = inject(DialogService);
  private toast = inject(MessageService);
  form = inject(FormBuilder).nonNullable.group({ email: ['', [Validators.required, Validators.email]], password: ['', [Validators.required, Validators.minLength(6)]], role: ['staff'] });
  roles: string[] = [];
  users: any[] = []; error = ''; saving = false;

  ngOnInit() {
    this.load();
    this.http.get<any>(`${API}/roles`).subscribe((r) => this.roles = r.items.map((x: any) => x.name));
  }
  bad(name: 'email' | 'password') { const c = this.form.controls[name]; return c.invalid && c.touched; }
  load() {
    this.http.get<any>(`${API}/users`).subscribe({ next: (r) => this.users = r.items, error: (e) => this.showError(e) });
  }
  add() {
    this.error = '';
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.saving = true;
    this.http.post(`${API}/users`, this.form.value).subscribe({
      next: () => { this.saving = false; this.form.reset({ email: '', password: '', role: 'staff' }); this.toast.add({ severity: 'success', summary: 'User added' }); this.load(); },
      error: (e) => { this.saving = false; this.showError(e); }
    });
  }
  async change(u: any, role: string) {
    if (await this.dialog.confirm(`Make ${u.email} ${role}?`)) this.update(u, { role }, 'Role changed');
    else this.load();
  }
  async reset(u: any) {
    const password = await this.dialog.prompt(`New password for ${u.email} (min 6)`, 'password');
    if (password) this.update(u, { password }, 'Password reset');
  }
  private update(u: any, body: object, done: string) {
    this.error = '';
    this.http.put(`${API}/users/${u._id}`, body).subscribe({
      next: () => { this.toast.add({ severity: 'success', summary: done }); this.load(); },
      error: (e) => this.showError(e)
    });
  }
  async remove(u: any) {
    if (!(await this.dialog.confirm(`Delete ${u.email}?`))) return;
    this.error = '';
    this.http.delete(`${API}/users/${u._id}`).subscribe({
      next: () => { this.toast.add({ severity: 'success', summary: 'User deleted' }); this.load(); },
      error: (e) => this.showError(e)
    });
  }
  private showError(e: any) { this.error = e.error?.message ?? 'Request failed'; }
}
