import { afterAll, describe, expect, it } from 'vitest';
import { createDb } from '../src/db/client';
import { seed } from '../src/db/seed';
import { bootstrap } from '../src/db/bootstrap';
import { assignRole, disableUser, removeRole } from '../src/db/access';
import { audit } from '../src/db/audit';

// Needs an EMPTY, disposable database.
describe.skipIf(!process.env.TEST_DATABASE_URL)('database safeguards', () => {
  process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
  const db = createDb();
  afterAll(() => db.$disconnect());
  const env = { BOOTSTRAP_ADMIN_EMAIL: 'a@example.test', BOOTSTRAP_ADMIN_NAME: 'A', BOOTSTRAP_ADMIN_PASSWORD: 'only-for-tests-123456' };
  const role = (name: string) => db.role.findUniqueOrThrow({ where: { name } });

  it('seeds repeatedly without duplicates or restoring removals', async () => {
    await seed(db);
    const editor = await role('Editor');
    await db.rolePermission.deleteMany({ where: { roleId: editor.id, permission: { code: 'news:publish' } } });
    const before = await db.rolePermission.count();
    expect(await seed(db)).toBe(0);
    expect(await db.rolePermission.count()).toBe(before);
  });
  it('bootstraps once and protects the last Super Admin', async () => {
    const id = await bootstrap(db, env);
    const user = await db.user.findUniqueOrThrow({ where: { id }, include: { roles: true } });
    expect(user.passwordHash.startsWith('$argon2id$')).toBe(true);
    expect(user.mustChangePassword).toBe(true);
    await expect(bootstrap(db, env)).rejects.toThrow('already exists');
    await expect(disableUser(db, id, id)).rejects.toThrow('last active Super Admin');
    await expect(removeRole(db, id, user.roles[0].id)).rejects.toThrow('last active Super Admin');
    await expect(db.user.delete({ where: { id } })).rejects.toThrow();
    expect((await db.user.findUniqueOrThrow({ where: { id } })).status).toBe('ACTIVE');
  });
  it('enforces scope, duplicates, escalation and append-only audit', async () => {
    const boss = await db.user.findFirstOrThrow();
    const u = await db.user.create({ data: { email: 'b@example.test', name: 'B', passwordHash: 'x', status: 'ACTIVE' } });
    await expect(assignRole(db, boss.id, u.id, (await role('Department Editor')).id)).rejects.toThrow('scope');
    const editor = await role('Editor');
    await assignRole(db, boss.id, u.id, editor.id);
    await expect(assignRole(db, boss.id, u.id, editor.id)).rejects.toThrow('Unique');
    await expect(assignRole(db, u.id, u.id, (await role('Super Admin')).id)).rejects.toThrow('Forbidden');
    const log = await audit(db, { action: 'password.change', entityType: 'User', changes: { newPassword: 'p' } });
    expect(log.changes).toEqual({ newPassword: '[redacted]' });
    await expect(db.auditLog.deleteMany()).rejects.toThrow('append-only');
  });
});
