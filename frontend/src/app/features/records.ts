import { Component, OnInit, inject } from '@angular/core';
import { DecimalPipe, NgClass } from '@angular/common';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpClient, HttpParams } from '@angular/common/http';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MessageService } from 'primeng/api';
import { AutoCompleteModule } from 'primeng/autocomplete';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { DatePickerModule } from 'primeng/datepicker';
import { DialogModule } from 'primeng/dialog';
import { IconFieldModule } from 'primeng/iconfield';
import { InputIconModule } from 'primeng/inputicon';
import { InputNumberModule } from 'primeng/inputnumber';
import { InputTextModule } from 'primeng/inputtext';
import { KeyFilterModule } from 'primeng/keyfilter';
import { MessageModule } from 'primeng/message';
import { PaginatorModule, PaginatorState } from 'primeng/paginator';
import { SelectModule } from 'primeng/select';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { TextareaModule } from 'primeng/textarea';
import { TooltipModule } from 'primeng/tooltip';
import { API, can } from '../core/api';
import { DialogService } from '../core/dialog';
import { Field, Page, display, severity, toDate, toIso } from './records.config';

@Component({
  standalone: true, templateUrl: './records.html',
  imports: [AutoCompleteModule, FormsModule, ReactiveFormsModule, RouterLink, DecimalPipe, NgClass, ButtonModule, CardModule, DatePickerModule, DialogModule, IconFieldModule, InputIconModule,
    InputNumberModule, InputTextModule, KeyFilterModule, MessageModule, PaginatorModule, SelectModule, TableModule, TagModule, TextareaModule, TooltipModule]
})
export class RecordsComponent implements OnInit {
  private http = inject(HttpClient);
  private route = inject(ActivatedRoute);
  private dialog = inject(DialogService);
  private toast = inject(MessageService);
  private router = inject(Router);
  by = 'all'; suggestions: any[] = [];
  byChoices = [{ label: 'All', value: 'all' }, { label: 'ID', value: 'id' }, { label: 'Name', value: 'name' }, { label: 'Policy number', value: 'policyNumber' }];
  page = this.route.snapshot.data as Page;
  items: any[] = []; total = 0; pageNo = 1; search = ''; status: string | null = null; city = ''; from: Date | null = null; to: Date | null = null;
  options: Record<string, { _id: string; label: string }[]> = {};
  form = new FormGroup<Record<string, FormControl>>({});
  editId = ''; showForm = false; loading = false; error = ''; saving = false;
  summary: any = null;  today = new Date();
  statuses = this.page.fields.find((f) => f.key === 'status')?.options;
  statusChoices = (this.statuses ?? []).map((s) => ({ label: s, value: s }));

  may(action: string) { return can(`${this.page.name}.${action}`); }
  approver = can('claims.approve');
  suggest(term: string) {
    this.http.get<any>(`${API}/${this.page.name}`, { params: { search: term, by: this.by, limit: 8 } }).subscribe((r) => this.suggestions = r.items.map((o: any) => ({
      _id: o._id, label: term,
      name: o.fullName ?? o.customer?.fullName ?? '',
      policy: o.policyNumber ?? o.policy?.policyNumber ?? o.policyNumbers?.join(', ') ?? ''
    })));
  }
  pick(o: { _id: string }) { this.router.navigate(['/', this.page.name, o._id]); }

  ngOnInit() {
    for (const field of this.page.fields) {
      const checks = field.optional || field.key === 'registrationDate' ? [] : [Validators.required];
      if (field.type === 'email') checks.push(Validators.email);
      if (field.type === 'number') checks.push(Validators.min(1));
      if (field.pattern) checks.push(Validators.pattern(field.pattern));
      this.form.addControl(field.key, new FormControl(null, checks));
      if (field.source && (this.may('create') || this.may('edit'))) this.http.get<any>(`${API}/${field.source}?limit=500`).subscribe((r) => this.options[field.key] = r.items.map(this.choice));
    }
    this.load();
    const id = this.route.snapshot.queryParamMap.get('edit');
    if (id) this.http.get<any>(`${API}/${this.page.name}/${id}`).subscribe({ next: (r) => this.open(r.record), error: (e) => this.showError(e) });
  }
  private choice = (o: any) => ({ _id: o._id, label: o.fullName ?? o.policyNumber });
  load() {
    this.loading = true;
    const filters: Record<string, string | number> = { page: this.pageNo, search: typeof this.search === 'string' ? this.search : '', by: this.by, status: this.status ?? '' };
    if (this.page.filters) Object.assign(filters, { city: this.city, registeredFrom: toIso(this.from), registeredTo: toIso(this.to) });
    this.http.get<any>(`${API}/${this.page.name}`, { params: new HttpParams({ fromObject: filters }) }).subscribe({
      next: (r) => { this.items = r.items; this.total = r.total; this.loading = false; },
      error: (e) => this.showError(e)
    });
    if (this.page.summary) this.http.get<any>(`${API}/summary/${this.page.name}`).subscribe((s) => this.summary = s);
  }
  apply() { this.pageNo = 1; this.load(); }
  onPage(e: PaginatorState) { this.pageNo = (e.page ?? 0) + 1; this.load(); }
  clearFilters() { this.search = this.city = ''; this.status = null; this.from = this.to = null; this.apply(); }
  // type in the dropdown's filter box to search beyond the first 500 records
  find(key: string, source: string, term: string) {
    const keep = this.options[key]?.find((o) => o._id === this.form.controls[key].value);
    this.http.get<any>(`${API}/${source}?limit=50&search=${encodeURIComponent(term)}`).subscribe((r) => {
      const found = r.items.map(this.choice);
      this.options[key] = keep && !found.some((o: any) => o._id === keep._id) ? [keep, ...found] : found;
    });
  }
  open(item?: any) {
    this.editId = item?._id ?? ''; this.showForm = true; this.error = '';
    this.form.reset();
    if (!item) { if (this.statuses) this.form.controls['status'].setValue(this.statuses[0]); return; }
    for (const f of this.page.fields) {
      let value = item[f.key]?._id ?? item[f.key];
      if (f.source && item[f.key]?._id && !this.options[f.key]?.some((o) => o._id === value)) this.options[f.key] = [this.choice(item[f.key]), ...(this.options[f.key] ?? [])];
      if (f.type === 'date') value = toDate(value);
      this.form.controls[f.key].setValue(value ?? null);
    }
  }
  save() {
    const { startDate, endDate } = this.form.value;
    if (startDate && endDate && endDate <= startDate) { this.error = 'End date must be after start date'; return; }
    if (this.form.invalid) { this.form.markAllAsTouched(); this.error = 'Please fill the highlighted fields'; return; }
    const body: Record<string, any> = {};
    for (const f of this.page.fields) {
      let v = this.form.controls[f.key].value;
      if (f.type === 'date') v = toIso(v);
      if (v !== '' && v !== null && v !== undefined) body[f.key] = v;
    }
    const url = `${API}/${this.page.name}`;
    this.saving = true; this.error = '';
    (this.editId ? this.http.put(`${url}/${this.editId}`, body) : this.http.post(url, body)).subscribe({
      next: () => { this.saving = false; this.showForm = false; this.toast.add({ severity: 'success', summary: 'Saved', detail: `The ${this.page.singular} was ${this.editId ? 'updated' : 'saved'}.` }); this.load(); },
      error: (e) => { this.saving = false; this.showError(e); }
    });
  }
  // one-click status changes; the API applies the same rules as the form
  async quick(item: any, status: string) {
    const rejectionReason = status === 'Rejected' ? (await this.dialog.prompt('Reason for rejection'))?.trim() : undefined;
    if (status === 'Rejected' ? !rejectionReason : !(await this.dialog.confirm(`Mark as ${status}?`))) return;
    this.http.put(`${API}/${this.page.name}/${item._id}`, { status, rejectionReason }).subscribe({
      next: () => { this.toast.add({ severity: 'success', summary: `Marked as ${status}` }); this.load(); },
      error: (e) => this.toast.add({ severity: 'error', summary: 'Not allowed', detail: e.error?.message ?? 'Request failed' })
    });
  }
  async remove(id: string) {
    if (!(await this.dialog.confirm('Delete this record?'))) return;
    this.http.delete(`${API}/${this.page.name}/${id}`).subscribe({
      next: () => { this.toast.add({ severity: 'success', summary: 'Deleted' }); this.load(); },
      error: (e) => this.toast.add({ severity: 'error', summary: 'Could not delete', detail: e.error?.message ?? 'Request failed' })
    });
  }
  show(item: any, key: string) { return display(item, key); }
  tag(status?: string) { return severity(status); }
  invalid(f: Field) { const c = this.form.controls[f.key]; return c.invalid && c.touched; }
  errorText(f: Field) { const c = this.form.controls[f.key]; return c.errors?.['required'] ? `${f.label} is required` : c.errors?.['min'] ? `${f.label} must be at least 1` : c.errors?.['email'] ? 'Enter a valid email address' : f.patternMessage ?? `${f.label} is not valid`; }
  private showError(e: any) { this.error = e.error?.message ?? 'Request failed'; this.loading = false; }
}
