import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
let dotenv = require('dotenv');
dotenv.config();
import { User, Customer, Policy, Claim, Payment, Role } from './models.js';
import { PERMISSIONS, expand, permissionsOf, seedRoles } from './access.js';

const { MONGO_URI, JWT_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD, PORT = 3000 } = process.env ;
if (!MONGO_URI || !JWT_SECRET) throw new Error('Set MONGO_URI and JWT_SECRET in .env');
const app = express();
app.use(cors(), express.json());
const fail = (status, message) => { throw Object.assign(new Error(message), { status }); };

app.post('/api/login', async (req, res) => {
  const user = await User.findOne({ email: String(req.body?.email) });
  if (!user || !(await bcrypt.compare(String(req.body?.password), user.password))) fail(401, 'Wrong email or password');
  res.json({ token: jwt.sign({ email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '8h' }) });
});

// the user is re-read on each request, so deleting or changing a role applies at once
app.use('/api', async (req, res, next) => {
  let email;
  try { ({ email } = jwt.verify(req.headers.authorization?.split(' ')[1], JWT_SECRET)); }
  catch { return res.status(401).json({ message: 'Please log in again' }); }
  const user = await User.findOne({ email });
  if (!user) return res.status(401).json({ message: 'Please log in again' });
  req.user = { email, role: user.role, permissions: await permissionsOf(user.role) };
  next();
});

const refreshStatuses = () => Promise.all([
  Policy.updateMany({ status: 'Active', endDate: { $lt: new Date() } }, { status: 'Expired' }),
  Payment.updateMany({ status: 'Pending', dueDate: { $lt: new Date() } }, { status: 'Overdue' })
]);

const escapeRegex = (text) => String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const links = (Model) => ['customer', 'policy'].filter((p) => Model.schema.path(p));
const need = (req, ...any) => any.some((p) => req.user.permissions.includes(p)) || fail(403, 'You do not have permission for this action');
const can = (...any) => (req, res, next) => { need(req, ...any); next(); };
const isAdmin = (req) => req.user.role === 'admin';
const checkRole = async (req, role) => {
  if (!(await Role.exists({ name: String(role) }))) fail(400, 'Invalid role');
  if (!isAdmin(req) && !(await permissionsOf(role)).every((p) => req.user.permissions.includes(p))) fail(403, 'You cannot assign a role with more access than yours');
};

app.get('/api/me', (req, res) => res.json(req.user));

// configuration page: which role is allowed to do what
app.get('/api/roles', can('roles.manage', 'users.manage'), async (req, res) => res.json({ items: await Role.find().sort('createdAt'), all: PERMISSIONS }));
const grant = (req) => {
  const list = expand(Array.isArray(req.body?.permissions) ? req.body.permissions : []);
  if (!isAdmin(req) && !list.every((p) => req.user.permissions.includes(p))) fail(403, 'You cannot grant access you do not have');
  return list;
};
app.post('/api/roles', can('roles.manage'), async (req, res) => {
  const name = String(req.body?.name ?? '').trim().toLowerCase();
  if (!/^[a-z][a-z0-9 _-]{1,29}$/.test(name)) fail(400, 'Role name: 2-30 letters, numbers, spaces, - or _');
  res.status(201).json(await Role.create({ name, permissions: grant(req) }));
});
const editable = async (req) => {
  const role = await Role.findById(req.params.id) ?? fail(404, 'Role not found');
  if (role.name === 'admin') fail(400, 'The admin role cannot be changed');
  if (role.name === req.user.role) fail(400, 'You cannot change your own role');
  if (!isAdmin(req) && !role.permissions.every((p) => req.user.permissions.includes(p))) fail(403, 'This role has more access than yours');
  return role;
};
app.put('/api/roles/:id', can('roles.manage'), async (req, res) => {
  const role = await editable(req);
  role.permissions = grant(req);
  res.json(await role.save());
});
app.delete('/api/roles/:id', can('roles.manage'), async (req, res) => {
  const role = await editable(req);
  if (role.name === 'staff') fail(400, 'The staff role is the default and cannot be deleted');
  if (await User.exists({ role: role.name })) fail(409, 'Move its users to another role first');
  await role.deleteOne();
  res.status(204).end();
});

app.get('/api/dashboard', can('dashboard.view'), async (req, res) => {
  await refreshStatuses();
  const [customers, activePolicies, pendingClaims, approvedClaims, paid, recent, claimsByStatus, policiesByType, newPolicies, newPayments] = await Promise.all([
    Customer.countDocuments(), Policy.countDocuments({ status: 'Active' }),
    Claim.countDocuments({ status: { $in: ['Submitted', 'Under Review'] } }),
    Claim.countDocuments({ status: 'Approved' }),
    Payment.aggregate([{ $match: { status: 'Paid' } }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
    Claim.find().sort('-updatedAt').limit(5).populate('customer', 'fullName'),
    Claim.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Policy.aggregate([{ $group: { _id: '$policyType', count: { $sum: 1 } } }]),
    Policy.find().sort('-createdAt').limit(5).populate('customer', 'fullName'),
    Payment.find().sort('-updatedAt').limit(5).populate('customer', 'fullName')
  ]);
  const activity = [
    ...recent.map((c) => ({ kind: 'claims', id: c._id, text: `${c.customer?.fullName}: claim ${c.status}`, at: c.updatedAt })),
    ...newPolicies.map((p) => ({ kind: 'policies', id: p._id, text: `${p.customer?.fullName}: policy ${p.policyNumber} added`, at: p.createdAt })),
    ...newPayments.map((m) => ({ kind: 'payments', id: m._id, text: `${m.customer?.fullName}: premium ${m.status}`, at: m.updatedAt }))
  ].sort((a, b) => b.at - a.at).slice(0, 10);
  res.json({ customers, activePolicies, pendingClaims, approvedClaims, collected: paid[0]?.total ?? 0, recent, claimsByStatus, policiesByType, activity });
});

// staff user management (admin only); passwords are never returned
app.get('/api/users', can('users.manage'), async (req, res) => {
  res.json({ items: await User.find({}, 'email role createdAt').sort('-createdAt') });
});
app.post('/api/users', can('users.manage'), async (req, res) => {
  const { email, password, role = 'staff' } = req.body ?? {};
  if (!/^\S+@\S+\.\S+$/.test(String(email))) fail(400, 'Enter a valid email');
  if (String(password ?? '').length < 6) fail(400, 'Password needs at least 6 characters');
  await checkRole(req, role);
  const user = await User.create({ email: String(email).trim(), password: await bcrypt.hash(String(password), 10), role });
  res.status(201).json({ _id: user._id, email: user.email, role: user.role });
});
app.put('/api/users/:id', can('users.manage'), async (req, res) => {
  const user = await User.findById(req.params.id) ?? fail(404, 'User not found');
  if (!isAdmin(req)) await checkRole(req, user.role);
  const { role, password } = req.body ?? {};
  if (role) {
    await checkRole(req, role);
    if (user.email === req.user.email && role !== user.role) fail(400, 'You cannot change your own role');
    user.role = role;
  }
  if (password !== undefined) {
    if (String(password).length < 6) fail(400, 'Password needs at least 6 characters');
    user.password = await bcrypt.hash(String(password), 10);
  }
  await user.save();
  res.json({ _id: user._id, email: user.email, role: user.role });
});
app.delete('/api/users/:id', can('users.manage'), async (req, res) => {
  const user = await User.findById(req.params.id) ?? fail(404, 'User not found');
  if (!isAdmin(req)) await checkRole(req, user.role);
  if (user.email === req.user.email) fail(400, 'You cannot delete your own account');
  await user.deleteOne();
  res.status(204).end();
});

// premium totals by status and dues in the next 30 days
app.get('/api/summary/payments', can('payments.view'), async (req, res) => {
  await refreshStatuses();
  const soon = new Date(Date.now() + 30 * 864e5);
  const [totals, upcoming] = await Promise.all([
    Payment.aggregate([{ $group: { _id: '$status', total: { $sum: '$amount' } } }]),
    Payment.find({ status: 'Pending', dueDate: { $lte: soon } }).sort('dueDate').limit(10).populate(links(Payment))
  ]);
  res.json({ totals: Object.fromEntries(totals.map((t) => [t._id, t.total])), upcoming });
});

const modules = {
  customers: { Model: Customer, search: ['fullName', 'email', 'mobile'] },
  policies: { Model: Policy, search: ['policyNumber', 'policyType'] },
  claims: { Model: Claim, search: ['description'] },
  payments: { Model: Payment, search: [] }
};
const find = (name) => modules[name] ?? fail(404, 'Not found');

// date-wise CSV report; ?from=YYYY-MM-DD&to=YYYY-MM-DD
app.get('/api/reports/:name', can('reports.view'), async (req, res) => {
  const { Model } = find(req.params.name);
  need(req, `${req.params.name}.view`);
  const { from, to } = req.query;
  const range = {};
  if (from) range.$gte = new Date(from);
  if (to) range.$lte = new Date(`${to}T23:59:59.999Z`);
  const rows = await Model.find(from || to ? { createdAt: range } : {}).populate(links(Model)).lean();
  const keys = Object.keys(Model.schema.paths).filter((k) => !['_id', '__v', 'history', 'renewals'].includes(k));
  const cell = (v) => {
    let s = String(v?.fullName ?? v?.policyNumber ?? (v instanceof Date ? v.toISOString().slice(0, 10) : v ?? ''));
    if (/^[=+\-@]/.test(s)) s = `'${s}`;
    return `"${s.replaceAll('"', '""')}"`;
  };
  if (req.query.format === 'json') {
    return res.json({ keys, total: rows.length, rows: rows.slice(0, 50).map((r) => keys.map((k) => cell(r[k]).slice(1, -1).replaceAll('""', '"'))) });
  }
  res.type('text/csv').send([keys.join(), ...rows.map((r) => keys.map((k) => cell(r[k])).join())].join('\n'));
});

// ?by=all|id|name|policyNumber
async function searchBy(Model, fields, text, by = 'all') {
  const term = new RegExp(escapeRegex(text), 'i');
  const id = { $expr: { $regexMatch: { input: { $toString: '$_id' }, regex: escapeRegex(text), options: 'i' } } };
  if (by === 'id') return [id];
  const or = [];
  if (by === 'all') or.push(id, ...fields.map((f) => ({ [f]: term })));
  if (by === 'all' || by === 'name') {
    or.push(Model === Customer ? { fullName: term } : { customer: { $in: await Customer.find({ fullName: term }).distinct('_id') } });
  }
  if (by === 'all' || by === 'policyNumber') {
    if (Model === Policy) or.push({ policyNumber: term });
    else if (Model === Customer) or.push({ _id: { $in: await Policy.find({ policyNumber: term }).distinct('customer') } });
    else or.push({ policy: { $in: await Policy.find({ policyNumber: term }).distinct('_id') } });
  }
  return or.length ? or : [id];
}

app.get('/api/:name', async (req, res) => {
  const { Model, search } = find(req.params.name);
  need(req, `${req.params.name}.view`);
  await refreshStatuses();
  const page = Math.max(Number(req.query.page) || 1, 1);
  const limit = Math.min(Number(req.query.limit) || 10, 500);
  const filter = {};
  if (req.query.status) filter.status = String(req.query.status);
  if (Model === Customer) {
    // city is part of the address text; registered range uses ?registeredFrom=&registeredTo= (YYYY-MM-DD)
    if (req.query.city) filter.address = new RegExp(escapeRegex(req.query.city), 'i');
    const { registeredFrom, registeredTo } = req.query;
    if (registeredFrom || registeredTo) {
      filter.registrationDate = {};
      if (registeredFrom) filter.registrationDate.$gte = new Date(String(registeredFrom));
      if (registeredTo) filter.registrationDate.$lte = new Date(`${registeredTo}T23:59:59.999Z`);
    }
  }
  if (req.query.search) filter.$or = await searchBy(Model, search, String(req.query.search).trim(), req.query.by);
  const [items, total] = await Promise.all([
    Model.find(filter).sort('-createdAt').skip((page - 1) * limit).limit(limit).populate(links(Model)),
    Model.countDocuments(filter)
  ]);
  if (Model !== Customer) return res.json({ items, total });
  const owned = req.user.permissions.includes('policies.view') ? await Policy.find({ customer: { $in: items.map((c) => c._id) } }, 'customer policyNumber').lean() : [];
  res.json({ items: items.map((c) => ({ ...c.toObject(), policyNumbers: owned.filter((p) => String(p.customer) === String(c._id)).map((p) => p.policyNumber) })), total });
});

// one record plus its related records (customer: policies; policy: claims and payments)
app.get('/api/:name/:id', async (req, res) => {
  const { name, id } = req.params;
  const { Model } = find(name);
  need(req, `${name}.view`);
  const record = await Model.findById(id).populate(links(Model)) ?? fail(404, 'Record not found');
  const related = {};
  if (name === 'customers') related.policies = await Policy.find({ customer: id }).sort('-createdAt');
  if (name === 'policies') {
    [related.claims, related.payments] = await Promise.all([
      Claim.find({ policy: id }).sort('-createdAt'), Payment.find({ policy: id }).sort('-dueDate')]);
    related.coverageUsed = related.claims.filter((c) => ['Approved', 'Settled'].includes(c.status)).reduce((t, c) => t + c.amount, 0);
  }
  for (const key of Object.keys(related)) {
    if (key !== 'coverageUsed' && !req.user.permissions.includes(`${key}.view`)) delete related[key];
  }
  res.json({ record, related });
});

async function save(req, res) {
  const { name, id } = req.params;
  const { Model } = find(name);
  need(req, `${name}.${id ? 'edit' : 'create'}`);
  const doc = id ? await Model.findById(id) ?? fail(404, 'Record not found') : new Model();
  const { history, renewals, _id, createdAt, updatedAt, ...data } = req.body;
  const oldStatus = id ? doc.status : null;
  const oldEnd = id ? doc.endDate : null;
  doc.set(data);
  if (name === 'policies' && doc.endDate <= doc.startDate) fail(400, 'End date must be after start date');
  if (name === 'policies' && id && doc.isModified('endDate') && doc.endDate > oldEnd) {
    doc.renewals.push({ previousEnd: oldEnd, newEnd: doc.endDate, by: req.user.email, at: new Date() });
  }
  if (name === 'claims' || name === 'payments') {
    const policy = await Policy.findById(doc.policy) ?? fail(400, 'Select a valid policy');
    doc.customer = policy.customer;
    const checkCover = name === 'claims' && (!id || doc.isModified('amount') || doc.isModified('policy') || (doc.isModified('status') && doc.status === 'Approved'));
    if (checkCover && doc.amount > policy.coverage) fail(400, `Claim amount is above the policy coverage (${policy.coverage})`);
    if (checkCover) {
      const [used] = await Claim.aggregate([{ $match: { policy: policy._id, _id: { $ne: doc._id }, status: { $in: ['Approved', 'Settled'] } } },
        { $group: { _id: null, total: { $sum: '$amount' } } }]);
      if (doc.status === 'Approved' && (used?.total ?? 0) + doc.amount > policy.coverage) fail(400, `Approved claims would exceed the policy coverage (${policy.coverage}); already approved: ${used?.total ?? 0}`);
    }
  }
  // any edit of a decided claim, not only a status change, needs approval rights
  if (name === 'claims' && ['Approved', 'Rejected', 'Settled'].includes(oldStatus) && doc.modifiedPaths().length) need(req, 'claims.approve');
  if (name === 'claims' && doc.status !== oldStatus) {
    if (['Approved', 'Rejected', 'Settled'].includes(doc.status)) need(req, 'claims.approve');
    if (doc.status === 'Rejected' && !doc.rejectionReason) fail(400, 'Rejection reason is required');
    doc.history.push({ status: doc.status, by: req.user.email, at: new Date() });
  }
  if (name === 'payments' && doc.status === 'Paid') doc.paidDate ??= new Date();
  if (name === 'payments' && doc.status !== 'Paid') doc.paidDate = undefined;
  res.status(id ? 200 : 201).json(await doc.save());
}
app.post('/api/:name', save);
app.put('/api/:name/:id', save);

app.delete('/api/:name/:id', async (req, res) => {
  const { name, id } = req.params;
  find(name);
  need(req, `${name}.delete`);
  const used = name === 'customers' ? await Policy.exists({ customer: id })
    : name === 'policies' ? (await Claim.exists({ policy: id })) || (await Payment.exists({ policy: id })) : false;
  if (used) fail(409, 'Delete the linked records first');
  await find(name).Model.findByIdAndDelete(id);
  res.status(204).end();
});

app.use((err, req, res, next) => {
  const status = err.status ?? (err.code === 11000 ? 409 : ['ValidationError', 'CastError'].includes(err.name) ? 400 : 500);
  if (status === 500) console.error(err);
  res.status(status).json({ message: status === 500 ? 'Something went wrong' : err.code === 11000 ? 'This value already exists'
    : err.name === 'ValidationError' ? Object.values(err.errors).map((e) => e.message).join(', ') : err.message });
});

await mongoose.connect(process.env.MONGODB_URI ?? MONGO_URI, { serverSelectionTimeoutMS: 10000 }  );
await seedRoles();
if (ADMIN_EMAIL && ADMIN_PASSWORD && !(await User.exists({}))) {
  await User.create({ email: ADMIN_EMAIL, password: await bcrypt.hash(ADMIN_PASSWORD, 10), role: 'admin' });
}
app.listen(PORT, () => console.log(`API on port ${PORT}`));
