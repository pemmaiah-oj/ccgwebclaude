import { PrismaClient } from '@prisma/client';
import { PERMISSIONS, ROLES, SCOPED_ROLES } from '@cc/shared';

/** Additive only. Existing roles receive just the permissions that are new in this run. */
export async function seed(db: PrismaClient) {
  for (const [role, codes] of Object.entries(ROLES))
    for (const c of codes) if (!PERMISSIONS.includes(c)) throw new Error(`Role ${role} references unknown permission ${c}`);
  return db.$transaction(async (tx) => {
    const old = new Set((await tx.permission.findMany()).map((p) => p.code));
    await tx.permission.createMany({ data: PERMISSIONS.map((code) => ({ code })), skipDuplicates: true });
    const ids = new Map((await tx.permission.findMany()).map((p) => [p.code, p.id]));
    let added = 0;
    for (const [name, codes] of Object.entries(ROLES)) {
      const existing = await tx.role.findUnique({ where: { name } });
      const role = existing ?? (await tx.role.create({ data: { name, departmentScoped: SCOPED_ROLES.includes(name) } }));
      const wanted = !existing || name === 'Super Admin' ? codes : codes.filter((c) => !old.has(c));
      added += (await tx.rolePermission.createMany({ data: wanted.map((c) => ({ roleId: role.id, permissionId: ids.get(c)! })), skipDuplicates: true })).count;
    }
    return added;
  });
}
