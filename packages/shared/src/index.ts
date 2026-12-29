export const PERMISSIONS = ['pages:create','pages:edit','pages:publish','news:edit','news:publish','menus:manage','media:upload','departments:edit','users:manage','roles:manage','settings:manage','enquiries:manage','audit:read'] as const;
export type Permission = (typeof PERMISSIONS)[number];

const author: Permission[] = ['pages:create','pages:edit','news:edit','media:upload','departments:edit'];
export const ROLES: Record<string, readonly Permission[]> = {
  'Super Admin': PERMISSIONS,
  Admin: PERMISSIONS.filter((p) => p !== 'roles:manage'),
  Editor: [...author, 'pages:publish', 'news:publish'],
  'Department Editor': author,
  'Admissions Officer': ['enquiries:manage'],
};

export interface Grant { permissions: readonly Permission[]; departmentId?: string | null }

/** A grant limited to a department never applies outside it, or to unscoped resources. */
export const can = (grants: readonly Grant[], permission: Permission, departmentId?: string) =>
  grants.some((g) => g.permissions.includes(permission) && (!g.departmentId || g.departmentId === departmentId));

/** Nobody can grant what they do not hold without department limits. */
export const canGrant = (actor: readonly Grant[], wanted: readonly Permission[]) =>
  wanted.every((p) => can(actor, p));
