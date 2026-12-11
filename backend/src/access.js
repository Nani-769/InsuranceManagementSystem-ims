import { Role } from './models.js';

export const MODULES = ['customers', 'policies', 'claims', 'payments'];
export const PERMISSIONS = ['dashboard.view', ...MODULES.flatMap((m) => ['view', 'create', 'edit', 'delete'].map((a) => `${m}.${a}`)),
  'claims.approve', 'reports.view', 'users.manage', 'roles.manage'];

// adds the view rights a permission cannot work without (forms need their dropdown lists)
export const expand = (list) => {
  const set = new Set(list.filter((p) => PERMISSIONS.includes(p)));
  for (const p of [...set]) {
    const [module, action] = p.split('.');
    if (MODULES.includes(module)) set.add(`${module}.view`);
    if (['create', 'edit'].includes(action)) {
      if (module === 'claims' || module === 'payments') set.add('policies.view');
      if (module === 'policies') set.add('customers.view');
    }
  }
  return [...set];
};

export const permissionsOf = async (role) => role === 'admin' ? PERMISSIONS : (await Role.findOne({ name: role }))?.permissions ?? [];

export async function seedRoles() {
  const staff = ['dashboard.view', 'reports.view', ...MODULES.flatMap((m) => [`${m}.create`, `${m}.edit`])];
  for (const [name, permissions] of [['admin', PERMISSIONS], ['staff', expand(staff)]]) {
    await Role.updateOne({ name }, { $setOnInsert: { permissions } }, { upsert: true });
  }
}
