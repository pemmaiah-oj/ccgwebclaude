
import { PrismaClient } from '@prisma/client';

const db = new PrismaClient();

async function main() {
  const roles = await db.role.findMany({
    orderBy: { name: 'asc' },
    include: {
      permissions: {
        include: {
          permission: true,
        },
      },
    },
  });

  for (const role of roles) {
    const permissions = role.permissions
      .map((item) => item.permission.code)
      .sort();

    console.log('\n--------------------------------');
    console.log('ROLE:', role.name);
    console.log('Department Scoped:', role.departmentScoped);
    console.log('Permission Count:', permissions.length);
    console.log('Permissions:', permissions);
  }
}

main()
  .catch(console.error)
  .finally(async () => {
    await db.$disconnect();
  });
