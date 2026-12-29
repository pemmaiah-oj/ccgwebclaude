import { PrismaClient } from '@prisma/client';
import { hash, argon2id } from 'argon2';
import { audit } from './audit';

export async function bootstrap(db: PrismaClient, env: Record<string, string | undefined>) {
  const email = env.BOOTSTRAP_ADMIN_EMAIL?.trim().toLowerCase();
  const name = env.BOOTSTRAP_ADMIN_NAME?.trim();
  const password = env.BOOTSTRAP_ADMIN_PASSWORD;
  if (!email?.includes('@') || !name || !password || password.length < 14)
    throw new Error('Set BOOTSTRAP_ADMIN_EMAIL, BOOTSTRAP_ADMIN_NAME and a BOOTSTRAP_ADMIN_PASSWORD of 14+ characters');
  const passwordHash = await hash(password, { type: argon2id });
  return db.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(727002)`;
    const role = await tx.role.findUnique({ where: { name: 'Super Admin' } });
    if (!role) throw new Error('Run the seed first');
    if (await tx.userRole.count({ where: { roleId: role.id } })) throw new Error('A Super Admin already exists');
    const user = await tx.user.create({ data: { email, name, passwordHash, status: 'ACTIVE', mustChangePassword: true, roles: { create: { roleId: role.id } } } });
    await audit(tx, { action: 'user.create', entityType: 'User', entityId: user.id, changes: { bootstrap: true } });
    return user.id;
  });
}
