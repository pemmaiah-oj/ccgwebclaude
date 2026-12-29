export const PERMISSIONS = ['pages:create','pages:edit','pages:publish','news:edit','news:publish','menus:manage','media:upload','departments:edit','users:manage','roles:manage','settings:manage','enquiries:manage','audit:read',
  'pages:delete','pages:manage','templates:manage','menus:publish','revisions:restore'] as const;
export type Permission = (typeof PERMISSIONS)[number];

const author: Permission[] = ['pages:create','pages:edit','news:edit','media:upload','departments:edit'];
export const ROLES: Record<string, readonly Permission[]> = {
  'Super Admin': PERMISSIONS,
  Admin: PERMISSIONS.filter((p) => p !== 'roles:manage'),
  Editor: [...author, 'pages:publish', 'news:publish', 'revisions:restore'],
  'Department Editor': author,
  'Admissions Officer': ['enquiries:manage'],
};

export const SCOPED_ROLES: readonly string[] = ['Department Editor'];
export interface Grant { role: string; permissions: readonly Permission[]; departmentId?: string | null }

const valid = (g: Grant) => SCOPED_ROLES.includes(g.role) === Boolean(g.departmentId);

/** resourceDepartmentId must come from the stored record, never from the request. */
export const can = (grants: readonly Grant[], permission: Permission, resourceDepartmentId?: string | null) =>
  grants.some((g) => valid(g) && g.permissions.includes(permission) &&
    (!g.departmentId || g.departmentId === resourceDepartmentId));

/** Only unscoped permissions can be passed on. */
export const canGrant = (actor: readonly Grant[], wanted: readonly Permission[]) =>
  wanted.every((p) => can(actor, p));

/** Admins manage only accounts and roles below Admin. */
export const canManageRole = (actor: readonly Grant[], targetRoles: readonly string[], role: string, permissions: readonly Permission[]) => {
  const isSuper = actor.some((g) => g.role === 'Super Admin' && valid(g));
  const high = [role, ...targetRoles].some((r) => r === 'Super Admin' || r === 'Admin');
  return can(actor, 'users:manage') && canGrant(actor, permissions) && (isSuper || !high);
};
