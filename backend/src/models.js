import mongoose from 'mongoose';
const { Schema, model } = mongoose;
const text = { type: String, required: true, trim: true };
const money = { type: Number, required: true, min: [1, 'Amounts must be at least 1'] };
const date = { type: Date, required: true };
const ref = (name) => ({ type: Schema.Types.ObjectId, ref: name, required: true });
const status = (list) => ({ type: String, enum: list, default: list[0] });
const make = (name, fields) => model(name, new Schema(fields, { timestamps: true }));

export const User = make('User', { email: { ...text, unique: true }, password: text, role: { type: String, default: 'staff' } });
export const Role = make('Role', { name: { ...text, unique: true }, permissions: [String] });
export const Customer = make('Customer', {
  fullName: { ...text, match: [/^\p{L}[\p{L}\p{M} .'-]{1,59}$/u, 'Enter a valid name'] }, email: { ...text, match: [/^\S+@\S+\.\S+$/, 'Enter a valid email'] }, mobile: { ...text, match: [/^\d{10}$/, 'Mobile must be 10 digits'] },
  address: text, dateOfBirth: { ...date, validate: [(d) => d < new Date(), 'Date of birth must be in the past'] }, registrationDate: { type: Date, default: Date.now }
});
export const Policy = make('Policy', {
  policyNumber: { ...text, unique: true }, customer: ref('Customer'), policyType: text,
  premium: money, coverage: money, startDate: date, endDate: date, status: status(['Pending', 'Active', 'Expired']),
  renewals: [{ previousEnd: Date, newEnd: Date, by: String, at: Date }]
});
export const Claim = make('Claim', {
  policy: ref('Policy'), customer: ref('Customer'), amount: money, description: text,
  status: status(['Submitted', 'Under Review', 'Approved', 'Rejected', 'Settled']),
  rejectionReason: String, history: [{ status: String, by: String, at: Date }]
});
export const Payment = make('Payment', {
  policy: ref('Policy'), customer: ref('Customer'), amount: money, dueDate: date,
  paidDate: Date, status: status(['Pending', 'Paid', 'Overdue'])
});
