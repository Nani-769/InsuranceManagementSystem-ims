export interface Field {
  key: string; label: string; type?: string; options?: string[]; source?: string; optional?: boolean;
  pattern?: string | RegExp; patternMessage?: string; maxlength?: number; keyfilter?: string; textarea?: boolean; icon?: string; placeholder?: string; full?: boolean;
}
export interface Page { title: string; name: string; singular: string; addLabel: string; fields: Field[]; summary?: boolean; filters?: boolean; }

// text shown for one field of a record (names for linked records, yyyy-mm-dd for dates)
export const display = (item: any, key: string) => {
  const v = item?.[key];
  if (v === undefined || v === null) return '';
  if (typeof v === 'object') return v.fullName ?? v.policyNumber ?? '';
  return /date/i.test(key) && typeof v === 'string' ? v.slice(0, 10) : v;
};
const policy: Field = { key: 'policy', label: 'Policy', source: 'policies' };
const status = (options: string[]): Field => ({ key: 'status', label: 'Status', options });

export const pages: Page[] = [
  { title: 'Customers', name: 'customers', singular: 'customer', addLabel: 'Register customer', filters: true, fields: [
    { key: 'fullName', label: 'Full name', icon: 'pi-user', placeholder: 'As on ID proof', pattern: /^\p{L}[\p{L}\p{M} .'-]{1,59}$/u, patternMessage: 'Use 2-60 letters, spaces, dot or hyphen' },
    { key: 'email', label: 'Email', type: 'email', icon: 'pi-envelope', placeholder: 'name@example.com' },
    { key: 'mobile', label: 'Mobile', icon: 'pi-phone', maxlength: 10, keyfilter: 'int', pattern: '^\\d{10}$', patternMessage: 'Mobile must be 10 digits', placeholder: '10-digit number' },
    { key: 'address', label: 'Address', textarea: true, full: true, placeholder: 'House, street, city, PIN' }, { key: 'dateOfBirth', label: 'Date of birth', type: 'date' },
    { key: 'registrationDate', label: 'Registered on', type: 'date' }] },
  { title: 'Policies', name: 'policies', singular: 'policy', addLabel: 'Add policy', fields: [
    { key: 'policyNumber', label: 'Policy number', icon: 'pi-hashtag' }, { key: 'customer', label: 'Customer', source: 'customers' },
    { key: 'policyType', label: 'Type', options: ['Life', 'Health', 'Vehicle', 'Home'] },
    { key: 'premium', label: 'Premium', type: 'number' }, { key: 'coverage', label: 'Coverage', type: 'number' },
    { key: 'startDate', label: 'Start', type: 'date' }, { key: 'endDate', label: 'End', type: 'date' },
    status(['Pending', 'Active', 'Expired'])] },
  { title: 'Claims', name: 'claims', singular: 'claim', addLabel: 'Register claim', fields: [
    policy, { key: 'amount', label: 'Amount', type: 'number' }, { key: 'description', label: 'Description', textarea: true, full: true },
    status(['Submitted', 'Under Review', 'Approved', 'Rejected', 'Settled']),
    { key: 'rejectionReason', label: 'Rejection reason', optional: true, textarea: true, full: true }] },
  { title: 'Premiums', name: 'payments', singular: 'premium', addLabel: 'Add premium', summary: true, fields: [
    policy, { key: 'amount', label: 'Amount', type: 'number' }, { key: 'dueDate', label: 'Due date', type: 'date' },
    status(['Pending', 'Paid', 'Overdue'])] }
];

// PrimeNG tag colour for a status text
export const severity = (status?: string): 'success' | 'warn' | 'danger' | 'info' => {
  if (['Active', 'Approved', 'Paid', 'Settled'].includes(status ?? '')) return 'success';
  if (['Pending', 'Submitted', 'Under Review'].includes(status ?? '')) return 'warn';
  if (['Expired', 'Rejected', 'Overdue'].includes(status ?? '')) return 'danger';
  return 'info';
};
// yyyy-mm-dd <-> Date in local time (the API stores plain dates)
export const toDate = (v?: string | null) => (v ? new Date(+v.slice(0, 4), +v.slice(5, 7) - 1, +v.slice(8, 10)) : null);
export const toIso = (d?: Date | null) => (d ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` : '');
