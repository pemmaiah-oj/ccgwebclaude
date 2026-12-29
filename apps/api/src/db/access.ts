import { Prisma, PrismaClient } from '@prisma/client';
import { canManageRole, Grant, Permission } from '@cc/shared';
import { audit } from './audit';

const include = { roles: { include: { role: { include: { permissions: { include: { permission: true } } } } } } };

/** Grants come only from the database. Inactive users have none. */
export async function loadGrants(tx: Prisma.TransactionClient, userId: string): Promise<Grant[]> {
  const user = await tx.user.findUnique({ where: { id: userId }, include });
  if (user?.status !== 'ACTIVE') return [];
  return user.roles.map((r) => ({ role: r.role.name, departmentId: r.departmentId,
    permissions: r.role.permissions.map((p) => p.permission.code as Permission) }));
}

async function authorize(tx: Prisma.TransactionClient, actorId: string, targetId: string, roleId: string) {
  const role = await tx.role.findUniqueOrThrow({ where: { id: roleId }, include: { permissions: { include: { permission: true } } } });
  const held = await tx.userRole.findMany({ where: { userId: targetId }, include: { role: true } });
  const ok = canManageRole(await loadGrants(tx, actorId), held.map((h) => h.role.name), role.name,
    role.permissions.map((p) => p.permission.code as Permission));
  if (!ok) throw new Error('Forbidden');
}

export const assignRole = (db: PrismaClient, actorId: string, userId: string, roleId: string, departmentId?: string) =>
  db.$transaction(async (tx) => {
    await authorize(tx, actorId, userId, roleId);
    await tx.userRole.create({ data: { userId, roleId, departmentId } });
    await audit(tx, { actorId, action: 'role.assign', entityType: 'User', entityId: userId, changes: { roleId, departmentId } });
  });

export const removeRole = (db: PrismaClient, actorId: string, userRoleId: string) =>
  db.$transaction(async (tx) => {
    const a = await tx.userRole.findUniqueOrThrow({ where: { id: userRoleId } });
    await authorize(tx, actorId, a.userId, a.roleId);
    await tx.userRole.delete({ where: { id: a.id } });
    await audit(tx, { actorId, action: 'role.remove', entityType: 'User', entityId: a.userId, changes: { roleId: a.roleId } });
  });

export const disableUser = (db: PrismaClient, actorId: string, userId: string) =>
  db.$transaction(async (tx) => {
    const held = await tx.userRole.findMany({ where: { userId } });
    for (const h of held) await authorize(tx, actorId, userId, h.roleId);
    if (!held.length && !(await loadGrants(tx, actorId)).some((g) => g.permissions.includes('users:manage') && !g.departmentId)) throw new Error('Forbidden');
    await tx.user.update({ where: { id: userId }, data: { status: 'DISABLED' } });
    await tx.session.updateMany({ where: { userId, revokedAt: null }, data: { revokedAt: new Date() } });
    await audit(tx, { actorId, action: 'user.disable', entityType: 'User', entityId: userId });
  });
