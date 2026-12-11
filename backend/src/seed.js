// Sample data: 5 South Indian customers with policies, claims and premium payments (all fictional).
// Run: npm run seed        (safe to repeat: existing records are skipped)
//      npm run seed -- --reset   (deletes ALL customers, policies, claims, payments first; users are kept)
import mongoose from 'mongoose';
import { Customer, Policy, Claim, Payment } from './models.js';
let dotenv = require('dotenv');
dotenv.config();
const uri = process.env.MONGO_URI ?? process.env.MONGODB_URI;
if (!uri) throw new Error('Set MONGO_URI in .env');
const day = (n) => new Date(Date.now() + n * 864e5);
const dob = (s) => new Date(s);

const customers = [MONGODB_URI
  { fullName: 'Venkata Ramana Reddy', email: 'ramana.reddy@example.com', mobile: '9848012345', dateOfBirth: dob('1985-03-14'),
    address: '12-4-56, Gandhi Nagar, Vijayawada, Andhra Pradesh 520010' },
  { fullName: 'Lakshmi Priya Natarajan', email: 'priya.natarajan@example.com', mobile: '9840123456', dateOfBirth: dob('1990-07-22'),
    address: '45, Anna Salai, T. Nagar, Chennai, Tamil Nadu 600017' },
  { fullName: 'Sreejith Menon', email: 'sreejith.menon@example.com', mobile: '9447012345', dateOfBirth: dob('1982-11-05'),
    address: 'Flat 3B, Marine Drive Apartments, Ernakulam, Kochi, Kerala 682031' },
  { fullName: 'Ananya Gowda', email: 'ananya.gowda@example.com', mobile: '9845012345', dateOfBirth: dob('1995-01-30'),
    address: '78, 12th Main, Jayanagar 4th Block, Bengaluru, Karnataka 560011' },
  { fullName: 'Mohammed Irfan Khan', email: 'irfan.khan@example.com', mobile: '9908012345', dateOfBirth: dob('1978-09-18'),
    address: 'H.No 8-2-293, Road No. 36, Jubilee Hills, Hyderabad, Telangana 500033' }
];

const policies = [
  { policyNumber: 'POL-2026-0001', who: 'ramana.reddy@example.com', policyType: 'Health', premium: 18500, coverage: 500000, startDate: day(-200), endDate: day(165), status: 'Active' },
  { policyNumber: 'POL-2026-0002', who: 'ramana.reddy@example.com', policyType: 'Vehicle', premium: 9200, coverage: 600000, startDate: day(-120), endDate: day(245), status: 'Active' },
  { policyNumber: 'POL-2026-0003', who: 'priya.natarajan@example.com', policyType: 'Life', premium: 24000, coverage: 2500000, startDate: day(-90), endDate: day(275), status: 'Active' },
  { policyNumber: 'POL-2026-0004', who: 'sreejith.menon@example.com', policyType: 'Home', premium: 7800, coverage: 3000000, startDate: day(-60), endDate: day(305), status: 'Active' },
  { policyNumber: 'POL-2026-0005', who: 'ananya.gowda@example.com', policyType: 'Health', premium: 15200, coverage: 400000, startDate: day(7), endDate: day(372), status: 'Pending' },
  { policyNumber: 'POL-2025-0006', who: 'irfan.khan@example.com', policyType: 'Vehicle', premium: 8600, coverage: 450000, startDate: day(-400), endDate: day(-35), status: 'Expired' }
];

// keyed by policy number; the customer is taken from the policy, as in the app
const claims = {
  'POL-2026-0001': [{ amount: 42000, description: 'Hospitalisation for dengue fever treatment', status: 'Under Review', steps: ['Submitted', 'Under Review'] }],
  'POL-2026-0002': [{ amount: 18500, description: 'Rear bumper and tail light repair after minor collision', status: 'Approved', steps: ['Submitted', 'Under Review', 'Approved'] }],
  'POL-2026-0004': [{ amount: 65000, description: 'Water damage to ground-floor ceiling during monsoon', status: 'Rejected',
    rejectionReason: 'Damage due to poor maintenance is excluded under the policy terms', steps: ['Submitted', 'Under Review', 'Rejected'] }]
};
const payments = {
  'POL-2026-0001': [{ amount: 18500, dueDate: day(-60), paidDate: day(-62), status: 'Paid' }, { amount: 18500, dueDate: day(20), status: 'Pending' }],
  'POL-2026-0002': [{ amount: 9200, dueDate: day(-110), paidDate: day(-112), status: 'Paid' }],
  'POL-2026-0003': [{ amount: 24000, dueDate: day(-85), paidDate: day(-85), status: 'Paid' }, { amount: 24000, dueDate: day(12), status: 'Pending' }],
  'POL-2026-0004': [{ amount: 7800, dueDate: day(-10), status: 'Overdue' }],
  'POL-2025-0006': [{ amount: 8600, dueDate: day(-390), paidDate: day(-392), status: 'Paid' }]
};

await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
if (process.argv.includes('--reset')) {
  await Promise.all([Claim.deleteMany(), Payment.deleteMany(), Policy.deleteMany(), Customer.deleteMany()]);
  console.log('Cleared customers, policies, claims and payments');
}

const add = { customers: 0, policies: 0, claims: 0, payments: 0 };
const customerId = {};
for (const c of customers) {
  const existing = await Customer.findOne({ email: c.email });
  customerId[c.email] = (existing ?? (add.customers++, await Customer.create(c)))._id;
}
for (const { who, ...p } of policies) {
  let policy = await Policy.findOne({ policyNumber: p.policyNumber });
  if (!policy) { policy = await Policy.create({ ...p, customer: customerId[who] }); add.policies++; }
  if (!(await Claim.exists({ policy: policy._id }))) {
    for (const { steps = [], ...c } of claims[p.policyNumber] ?? []) {
      await Claim.create({ ...c, policy: policy._id, customer: policy.customer,
        history: steps.map((status, i) => ({ status, by: i === 0 ? 'staff' : 'admin@example.com', at: day(-20 + i * 3) })) });
      add.claims++;
    }
  }
  if (!(await Payment.exists({ policy: policy._id }))) {
    for (const pay of payments[p.policyNumber] ?? []) { await Payment.create({ ...pay, policy: policy._id, customer: policy.customer }); add.payments++; }
  }
}
console.log('Added:', add);
await mongoose.disconnect();
