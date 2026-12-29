import { PrismaClient } from '@prisma/client';
import { PERMISSIONS, ROLES } from '@cc/shared';

const db = new PrismaClient();
async function main() {
  for (const code of PERMISSIONS)
    await db.permission.upsert({ where: { code }, update: {}, create: { code } });
  for (const [name, codes] of Object.entries(ROLES)) {
    const role = await db.role.upsert({ where: { name }, update: {}, create: { name } });
    const perms = await db.permission.findMany({ where: { code: { in: [...codes] } } });
    await db.rolePermission.createMany({ data: perms.map((p) => ({ roleId: role.id, permissionId: p.id })), skipDuplicates: true });
  }
}
main().finally(() => db.$disconnect());
