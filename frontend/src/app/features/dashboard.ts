import { Component, inject } from '@angular/core';
import { AsyncPipe, DecimalPipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { CardModule } from 'primeng/card';
import { ChartModule } from 'primeng/chart';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { TimelineModule } from 'primeng/timeline';
import { map } from 'rxjs';
import { API } from '../core/api';
import { severity } from './records.config';

const COLORS = ['#2563eb', '#16a34a', '#f59e0b', '#dc2626', '#7c3aed', '#0891b2'];

@Component({ standalone: true, imports: [AsyncPipe, DecimalPipe, RouterLink, CardModule, ChartModule, TableModule, TagModule, TimelineModule], template: `
<div class="page-head"><h2>Dashboard</h2></div>
@if (data$ | async; as d) {
  
  <h5>Working in Progress...</h5>
} @else { <p>Loading…</p> }` })
export class DashboardComponent {
  data$ = inject(HttpClient).get<any>(`${API}/dashboard`).pipe(map((d) => d));
  pie = { plugins: { legend: { position: 'bottom' } }, maintainAspectRatio: false };
  bar = { plugins: { legend: { display: false } }, maintainAspectRatio: false, scales: { y: { beginAtZero: true, ticks: { precision: 0 } } } };
  chart(list: { _id: string; count: number }[]) {
    return { labels: list.map((x) => x._id), datasets: [{ data: list.map((x) => x.count), backgroundColor: list.map((_, i) => COLORS[i % COLORS.length]) }] };
  }
  tag(status?: string) { return severity(status); }
}

// <div class="stats">
//     <p-card><div class="stat"><span class="icon pi pi-users"></span><div><small>Customers</small><strong>{{ d.customers }}</strong></div></div></p-card>
//     <p-card><div class="stat"><span class="icon pi pi-shield"></span><div><small>Active policies</small><strong>{{ d.activePolicies }}</strong></div></div></p-card>
//     <p-card><div class="stat"><span class="icon pi pi-hourglass"></span><div><small>Pending claims</small><strong>{{ d.pendingClaims }}</strong></div></div></p-card>
//     <p-card><div class="stat"><span class="icon pi pi-check-circle"></span><div><small>Approved claims</small><strong>{{ d.approvedClaims }}</strong></div></div></p-card>
//     <p-card><div class="stat"><span class="icon pi pi-wallet"></span><div><small>Premium collected</small><strong>₹{{ d.collected | number }}</strong></div></div></p-card>
//   </div>
//   <div class="grid2">
//     <p-card header="Claims by status">
//       @if (d.claimsByStatus.length) { <p-chart type="doughnut" [data]="chart(d.claimsByStatus)" [options]="pie" height="260px" /> } @else { <p>No claims yet.</p> }
//     </p-card>
//     <p-card header="Policies by type">
//       @if (d.policiesByType.length) { <p-chart type="bar" [data]="chart(d.policiesByType)" [options]="bar" height="260px" /> } @else { <p>No policies yet.</p> }
//     </p-card>
//   </div>
// <div class="grid2">
//     <p-card header="Recent activity">
//       <p-timeline [value]="d.activity" styleClass="w-full">
//         <ng-template pTemplate="content" let-a><a [routerLink]="['/', a.kind, a.id]">{{ a.text }}</a><br><small>{{ a.at.slice(0, 16).replace('T', ' ') }}</small></ng-template>
//       </p-timeline>
//       @if (!d.activity.length) { <p>No activity yet.</p> }
//     </p-card>
//     <p-card header="Recent claims">
//       <p-table [value]="d.recent" styleClass="p-datatable-sm">
//         <ng-template pTemplate="header"><tr><th>Customer</th><th>Description</th><th>Status</th></tr></ng-template>
//         <ng-template pTemplate="body" let-c><tr><td><a [routerLink]="['/claims', c._id]">{{ c.customer?.fullName }}</a></td><td>{{ c.description }}</td><td><p-tag [value]="c.status" [severity]="tag(c.status)" /></td></tr></ng-template>
//         <ng-template pTemplate="emptymessage"><tr><td colspan="3">No claims yet.</td></tr></ng-template>
//       </p-table>
//     </p-card>
//   </div>