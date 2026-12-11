// Run with the API and MongoDB already running: API_URL=http://localhost:3000/api ADMIN_EMAIL=.. ADMIN_PASSWORD=.. npm test
import test from 'node:test';
import assert from 'node:assert/strict';

const API = process.env.API_URL ?? 'http://localhost:3000/api';
let token;
const call = async (method, path, body) => {
  const res = await fetch(API + path, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body && JSON.stringify(body) });
  return { status: res.status, data: res.status === 204 ? null : await res.json() };
};
const day = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);

test('login and full claim flow', async () => {
  const login = await fetch(`${API}/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD }) });
  assert.equal(login.status, 200);
  token = (await login.json()).token;

  const stamp = Date.now();
  const c = await call('POST', '/customers', { fullName: 'Test User', email: `t${stamp}@x.com`, mobile: '9876543210', address: 'Anantapur', dateOfBirth: '1990-01-01' });
  assert.equal(c.status, 201);
  const p = await call('POST', '/policies', { policyNumber: `P${stamp}`, customer: c.data._id, policyType: 'Health', premium: 1000, coverage: 5000, startDate: day(-1), endDate: day(365), status: 'Active' });
  assert.equal(p.status, 201);

  assert.equal((await call('POST', '/claims', { policy: p.data._id, amount: 9000, description: 'too big' })).status, 400);
  const claim = await call('POST', '/claims', { policy: p.data._id, amount: 3000, description: 'ok' });
  assert.equal(claim.status, 201);
  assert.equal((await call('PUT', `/claims/${claim.data._id}`, { status: 'Approved' })).status, 200);
  const second = await call('POST', '/claims', { policy: p.data._id, amount: 3000, description: 'second' });
  assert.equal((await call('PUT', `/claims/${second.data._id}`, { status: 'Approved' })).status, 400); // total above coverage

  const pay = await call('POST', '/payments', { policy: p.data._id, amount: 1000, dueDate: day(10) });
  assert.equal((await call('PUT', `/payments/${pay.data._id}`, { status: 'Paid' })).status, 200);
  assert.equal((await call('GET', `/payments?search=P${stamp}`)).data.total, 1);

  const end = day(730);
  await call('PUT', `/policies/${p.data._id}`, { endDate: end });
  assert.equal((await call('GET', `/policies/${p.data._id}`)).data.record.renewals.length, 1);
  // customer filters: city (in address) and registration date range
  assert.equal((await call('GET', `/customers?search=t${stamp}&city=anantapur`)).data.total, 1);
  assert.equal((await call('GET', `/customers?search=t${stamp}&city=nowhere`)).data.total, 0);
  assert.equal((await call('GET', `/customers?search=t${stamp}&registeredFrom=${day(-1)}&registeredTo=${day(1)}`)).data.total, 1);
  assert.equal((await call('GET', `/customers?search=t${stamp}&registeredFrom=${day(5)}`)).data.total, 0);
  assert.equal((await call('DELETE', `/customers/${c.data._id}`)).status, 409);
});

// roles, users, dashboard and reports (needs the admin from .env; creates and removes its own staff user)
test('roles, users, dashboard and reports', async () => {
  const stamp = Date.now();
  const staffEmail = `staff${stamp}@x.com`;
  const created = await call('POST', '/users', { email: staffEmail, password: 'secret1', role: 'staff' });
  assert.equal(created.status, 201);
  assert.equal(created.data.password, undefined); // never returned
  assert.equal((await call('POST', '/users', { email: staffEmail, password: 'secret1' })).status, 409); // duplicate
  assert.equal((await call('POST', '/users', { email: 'bad', password: 'secret1' })).status, 400);
  assert.equal((await call('POST', '/users', { email: `s2${stamp}@x.com`, password: '123' })).status, 400);

  const adminToken = token;
  const login = await fetch(`${API}/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: staffEmail, password: 'secret1' }) });
  assert.equal(login.status, 200);
  token = (await login.json()).token; // act as staff

  assert.equal((await call('GET', '/users')).status, 403);
  const c = await call('POST', '/customers', { fullName: 'Staff Cust', email: `sc${stamp}@x.com`, mobile: '9876543210', address: 'Hyderabad', dateOfBirth: '1991-02-03' });
  assert.equal(c.status, 201);
  const p = await call('POST', '/policies', { policyNumber: `S${stamp}`, customer: c.data._id, policyType: 'Life', premium: 500, coverage: 10000, startDate: day(-1), endDate: day(300), status: 'Active' });
  const claim = await call('POST', '/claims', { policy: p.data._id, amount: 1000, description: 'staff claim' });
  assert.equal(claim.status, 201);
  assert.equal((await call('PUT', `/claims/${claim.data._id}`, { status: 'Under Review' })).status, 200); // allowed
  assert.equal((await call('PUT', `/claims/${claim.data._id}`, { status: 'Approved' })).status, 403);     // admin only
  assert.equal((await call('DELETE', `/customers/${c.data._id}`)).status, 403);
  assert.equal((await fetch(`${API}/customers`)).status, 401); // no token

  token = adminToken;
  assert.equal((await call('PUT', `/claims/${claim.data._id}`, { status: 'Rejected' })).status, 400); // reason required
  assert.equal((await call('PUT', `/claims/${claim.data._id}`, { status: 'Rejected', rejectionReason: 'Not covered' })).status, 200);
  const detail = await call('GET', `/claims/${claim.data._id}`);
  assert.equal(detail.data.record.history.length, 3); // Submitted, Under Review, Rejected

  const dash = await call('GET', '/dashboard');
  assert.equal(dash.status, 200);
  assert.ok(dash.data.customers >= 1 && Array.isArray(dash.data.activity));
  assert.equal((await call('GET', '/summary/payments')).status, 200);

  const csv = await fetch(`${API}/reports/customers`, { headers: { Authorization: `Bearer ${token}` } });
  assert.equal(csv.status, 200);
  assert.match(csv.headers.get('content-type'), /text\/csv/);
  const preview = await call('GET', '/reports/policies?format=json');
  assert.ok(preview.data.total >= 1 && preview.data.keys.includes('policyNumber'));

  // admin cannot change or delete own account; role and password changes work
  const users = (await call('GET', '/users')).data.items;
  const staff = users.find((u) => u.email === staffEmail);
  const me = users.find((u) => u.email === process.env.ADMIN_EMAIL);
  assert.equal((await call('PUT', `/users/${me._id}`, { role: 'staff' })).status, 400);
  assert.equal((await call('DELETE', `/users/${me._id}`)).status, 400);
  assert.equal((await call('PUT', `/users/${staff._id}`, { role: 'admin', password: 'newpass1' })).status, 200);
  assert.equal((await call('DELETE', `/users/${staff._id}`)).status, 204);
  const gone = await fetch(`${API}/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: staffEmail, password: 'newpass1' }) });
  assert.equal(gone.status, 401);
});

test('custom roles and search', async () => {
  const stamp = Date.now(), email = `agent${stamp}@x.com`;
  const role = await call('POST', '/roles', { name: `agent${stamp}`, permissions: ['claims.create'] });
  assert.equal(role.status, 201);
  assert.ok(role.data.permissions.includes('policies.view')); // added automatically
  assert.equal((await call('POST', '/users', { email, password: 'secret1', role: role.data.name })).status, 201);
  const found = await call('GET', '/customers?by=name&search=Test');
  const first = found.data.items[0];
  assert.ok((await call('GET', `/customers?by=id&search=${first._id}`)).data.total === 1);
  assert.ok((await call('GET', `/customers?by=policyNumber&search=${first.policyNumbers[0]}`)).data.total >= 1);
  const admin = token;
  const login = await fetch(`${API}/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password: 'secret1' }) });
  token = (await login.json()).token;
  assert.equal((await call('GET', '/claims')).status, 200);
  assert.equal((await call('GET', '/customers')).status, 403);
  assert.equal((await call('GET', '/roles')).status, 403);
  token = admin;
});
