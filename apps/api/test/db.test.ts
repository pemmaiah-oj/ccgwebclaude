import { afterAll, describe, expect, it } from 'vitest';
import { createDb } from '../src/db/client';
import { seed } from '../src/db/seed';
import { bootstrap } from '../src/db/bootstrap';
import { assignRole, disableUser, removeRole } from '../src/db/access';
import { audit } from '../src/db/audit';
import { assertValidMenuParent, assertValidPageParent } from '../src/db/tree';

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
  it('protects CMS trees, targets and history', async () => {
    const user = await db.user.findFirstOrThrow();
    const by = { createdById: user.id, updatedById: user.id, content: {} };
    const a = await db.page.create({ data: { ...by, title: 'A', slug: 'a' } });
    const b = await db.page.create({ data: { ...by, title: 'B', slug: 'b', parentId: a.id } });
    await expect(db.$transaction((tx) => assertValidPageParent(tx, a.id, b.id))).rejects.toThrow('Circular');
    await db.pageRevision.create({ data: { pageId: b.id, number: 1, title: 'B', content: {}, editorId: user.id } });
    await expect(db.page.delete({ where: { id: b.id } })).rejects.toThrow();
    const menu = await db.navigationMenu.create({ data: { name: 'Header', location: 'HEADER' } });
    await expect(db.navigationItem.create({ data: { menuId: menu.id, label: 'x', type: 'PAGE' } })).rejects.toThrow();
    const item = (parentId?: string) => db.navigationItem.create({ data: { menuId: menu.id, parentId, label: 'x', type: 'CUSTOM_URL', url: '/x' } });
    const one = await item(); const two = await item(one.id); const three = await item(two.id);
    await expect(db.$transaction((tx) => assertValidMenuParent(tx, menu.id, null, three.id))).rejects.toThrow('levels');
    await expect(db.$transaction((tx) => assertValidMenuParent(tx, menu.id, one.id, three.id))).rejects.toThrow('Circular');
  });
});
