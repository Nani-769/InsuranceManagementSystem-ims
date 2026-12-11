import { Component, OnInit, inject } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { API, can } from '../core/api';
import { DialogService } from '../core/dialog';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { MessageModule } from 'primeng/message';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { Page, display, severity } from './records.config';

// One record with its related records: customer -> policies, policy -> claims + payments,
// claim -> status history, paid premium -> printable receipt
@Component({ standalone: true, imports: [RouterLink, DecimalPipe, ButtonModule, CardModule, MessageModule, TableModule, TagModule], templateUrl: './detail.html' })
export class DetailComponent implements OnInit {
  private http = inject(HttpClient);
  private route = inject(ActivatedRoute);
  private dialog = inject(DialogService);
  page = this.route.snapshot.data as Page;
  record: any = null; related: any = {}; error = '';

  mayEdit = can(`${this.page.name}.edit`);
  ngOnInit() { this.load(); }
  load() {
    this.http.get<any>(`${API}/${this.page.name}/${this.route.snapshot.paramMap.get('id')}`).subscribe({
      next: (r) => { this.record = r.record; this.related = r.related; },
      error: (e) => this.error = e.error?.message ?? 'Request failed'
    });
  }
  show(item: any, key: string) { return display(item, key); }
  async renew() {
    if (!(await this.dialog.confirm('Extend this policy by one year?'))) return;
    const end = new Date(Math.max(Date.parse(this.record.endDate), Date.now()));
    end.setFullYear(end.getFullYear() + 1);
    this.error = '';
    this.http.put(`${API}/policies/${this.record._id}`, { endDate: end.toISOString().slice(0, 10), status: 'Active' }).subscribe({
      next: () => this.load(),
      error: (e) => this.error = e.error?.message ?? 'Request failed'
    });
  }
  tag(status?: string) { return severity(status); }
  print() { window.print(); }
}
