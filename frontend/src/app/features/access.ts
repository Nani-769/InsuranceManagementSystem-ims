import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { MessageService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { API, role } from '../core/api';
import { DialogService } from '../core/dialog';

@Component({ standalone: true, template: `<h2>No access</h2><p>Your role cannot open this page. Pick a page from the menu or ask an administrator.</p>` })
export class DeniedComponent {}

// Configuration: tick what each role is allowed to do (the API enforces it)
@Component({ standalone: true, imports: [FormsModule, ButtonModule, InputTextModule], template: `
<div class="page-head"><h2>Access control</h2></div>
<form class="toolbar" (ngSubmit)="add()">
  <input pInputText name="name" [(ngModel)]="name" placeholder="New role, e.g. agent" maxlength="30">
  <p-button type="submit" label="Add role" icon="pi pi-plus" [disabled]="name.trim().length < 2" />
</form>
<div style="overflow-x:auto"><table class="matrix">
  <thead><tr><th>Permission</th>@for (r of roles; track r._id) { <th>{{ r.name }}</th> }</tr></thead>
  <tbody>@for (p of all; track p) { <tr><td>{{ p.replace('.', ' : ') }}</td>
    @for (r of roles; track r._id) { <td><input type="checkbox" [attr.aria-label]="r.name + ' ' + p" [checked]="r.permissions.includes(p)" [disabled]="locked(r)" (change)="toggle(r, p)"></td> }</tr> }
    <tr><td></td>@for (r of roles; track r._id) { <td>@if (!locked(r)) {
      <p-button label="Save" size="small" (onClick)="save(r)" />
      @if (r.name !== 'staff') { <p-button icon="pi pi-trash" size="small" [text]="true" severity="danger" ariaLabel="Delete role" (onClick)="remove(r)" /> }
    } @else { <small>locked</small> }</td> }</tr>
  </tbody></table></div>` })
export class AccessComponent implements OnInit {
  private http = inject(HttpClient);
  private toast = inject(MessageService);
  private dialog = inject(DialogService);
  roles: any[] = []; all: string[] = []; name = '';
  ngOnInit() { this.load(); }
  load() { this.http.get<any>(`${API}/roles`).subscribe((r) => { this.roles = r.items; this.all = r.all; }); }
  locked(r: any) { return r.name === 'admin' || r.name === role(); }
  toggle(r: any, p: string) { r.permissions = r.permissions.includes(p) ? r.permissions.filter((x: string) => x !== p) : [...r.permissions, p]; }
  add() { this.run(this.http.post(`${API}/roles`, { name: this.name, permissions: [] }), 'Role added'); this.name = ''; }
  save(r: any) { this.run(this.http.put(`${API}/roles/${r._id}`, { permissions: r.permissions }), `Saved ${r.name}`); }
  async remove(r: any) { if (await this.dialog.confirm(`Delete role ${r.name}?`)) this.run(this.http.delete(`${API}/roles/${r._id}`), 'Role deleted'); }
  private run(request: ReturnType<HttpClient['get']>, done: string) {
    request.subscribe({
      next: () => { this.toast.add({ severity: 'success', summary: done }); this.load(); },
      error: (e) => this.toast.add({ severity: 'error', summary: 'Not saved', detail: e.error?.message ?? 'Request failed' })
    });
  }
}
