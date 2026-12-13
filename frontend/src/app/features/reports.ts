import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { DatePickerModule } from 'primeng/datepicker';
import { MessageModule } from 'primeng/message';
import { TableModule } from 'primeng/table';
import { API } from '../core/api';
import { toIso } from './records.config';

@Component({ standalone: true, imports: [FormsModule, ButtonModule, CardModule, DatePickerModule, MessageModule, TableModule], template: `
<div class="page-head"><h2>Reports</h2></div>
<p-card>
 <h2>Reports Work in progress...</h2>
</p-card>
@if (error) { <p-message severity="error" [text]="error" [style]="{ marginTop: '12px' }" /> }
@if (preview) {
  <p style="margin:16px 0 8px">{{ preview.name }}: showing {{ preview.rows.length }} of {{ preview.total }} rows</p>
  <p-table [value]="preview.rows" [scrollable]="true" styleClass="p-datatable-sm" [tableStyle]="{ 'min-width': '40rem' }">
    <ng-template pTemplate="header"><tr>@for (k of preview.keys; track k) { <th>{{ k }}</th> }</tr></ng-template>
    <ng-template pTemplate="body" let-r><tr>@for (c of r; track $index) { <td>{{ c }}</td> }</tr></ng-template>
  </p-table>
}` })
export class ReportsComponent {
  private http = inject(HttpClient);
  names = ['customers', 'policies', 'claims', 'payments']; from: Date | null = null; to: Date | null = null; error = '';
  preview: any = null;
  show(name: string) {
    this.error = ''; this.preview = null;
    this.http.get<any>(`${API}/reports/${name}?format=json&from=${toIso(this.from)}&to=${toIso(this.to)}`).subscribe({
      next: (r) => this.preview = { name, ...r },
      error: () => this.error = 'Preview failed'
    });
  }
  download(name: string) {
    this.http.get(`${API}/reports/${name}?from=${toIso(this.from)}&to=${toIso(this.to)}`, { responseType: 'blob' }).subscribe({
      next: (file) => {
        const link = document.createElement('a');
        link.href = URL.createObjectURL(file); link.download = `${name}.csv`; link.click();
        URL.revokeObjectURL(link.href);
      },
      error: () => this.error = 'Export failed'
    });
  }
}

//  <div class="toolbar">
//     <p-datepicker [(ngModel)]="from" placeholder="From" dateFormat="yy-mm-dd" [showIcon]="true" [showClear]="true" appendTo="body" />
//     <p-datepicker [(ngModel)]="to" placeholder="To" dateFormat="yy-mm-dd" [showIcon]="true" [showClear]="true" appendTo="body" />
//   </div>
//   <div class="toolbar">
//     @for (n of names; track n) {
//       <p-button [label]="'Export ' + n + ' CSV'" icon="pi pi-download" (onClick)="download(n)" />
//       <p-button [label]="'Preview ' + n" icon="pi pi-eye" severity="secondary" [outlined]="true" (onClick)="show(n)" />
//     }
//   </div>