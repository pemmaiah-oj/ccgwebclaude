import { afterAll, describe, expect, it } from 'vitest';
import { createDb } from '../src/db/client';
import { seed } from '../src/db/seed';
import { bootstrap } from '../src/db/bootstrap';
import { assignRole, disableUser, removeRole } from '../src/db/access';
import { audit } from '../src/db/audit';
import { assertValidMenuParent, assertValidPageParent, height } from '../src/db/tree';
import { createPage, publishPage, updatePage } from '../src/modules/pages/pages.service';
import { createItem, createMenu, updateItem } from '../src/modules/navigation/navigation.service';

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

describe.skipIf(!process.env.TEST_DATABASE_URL)('page and menu services', () => {
  const db = createDb();
  afterAll(() => db.$disconnect());
  let boss: string;
  const page = (slug: string, extra = {}, actor = boss) => createPage(db, actor, { title: slug, slug, content: {}, ...extra });
  const link = (menuId: string, parentId?: string) => createItem(db, boss, { menuId, parentId, label: 'x', type: 'CUSTOM_URL', url: '/x' });
  const missing = '00000000-0000-0000-0000-000000000000';

  it('validates page create and move, and rolls back failures', async () => {
    boss = (await db.user.findUniqueOrThrow({ where: { email: 'a@example.test' } })).id;
    const a = await page('p-a');
    const b = await page('p-b', { parentId: a.id });
    await expect(updatePage(db, boss, a.id, { parentId: b.id })).rejects.toThrow('Circular');
    await expect(updatePage(db, boss, a.id, { parentId: a.id })).rejects.toThrow('Circular');
    await expect(page('p-c', { parentId: missing })).rejects.toThrow('Parent not found');
    expect(await db.page.count({ where: { slug: 'p-c' } })).toBe(0);
  });
  it('rejects another page’s revision, in the service and the database', async () => {
    const a = await page('r-a');
    const b = await page('r-b');
    const other = await db.pageRevision.findFirstOrThrow({ where: { pageId: b.id } });
    await expect(publishPage(db, boss, a.id, other.id)).rejects.toThrow('does not belong');
    await expect(db.page.update({ where: { id: a.id }, data: { publishedRevisionId: other.id } })).rejects.toThrow('another page');
  });
  it('keeps a department editor inside the department', async () => {
    const [d1, d2] = await Promise.all(['d1', 'd2'].map((s) => db.department.create({ data: { name: s, slug: s } })));
    const user = await db.user.create({ data: { email: 'c@example.test', name: 'C', passwordHash: 'x', status: 'ACTIVE' } });
    const role = await db.role.findUniqueOrThrow({ where: { name: 'Department Editor' } });
    await assignRole(db, boss, user.id, role.id, d1.id);
    const theirs = await page('s-2', { departmentId: d2.id });
    const mine = await page('s-1', { departmentId: d1.id }, user.id);
    await expect(updatePage(db, user.id, theirs.id, { title: 'no' })).rejects.toThrow('Forbidden');
    await expect(updatePage(db, user.id, mine.id, { parentId: theirs.id })).rejects.toThrow('Forbidden');
    await expect(updatePage(db, user.id, mine.id, { departmentId: d2.id })).rejects.toThrow('Forbidden');
    const rev = await db.pageRevision.findFirstOrThrow({ where: { pageId: mine.id } });
    await expect(publishPage(db, user.id, mine.id, rev.id)).rejects.toThrow('Forbidden');
    await expect(createMenu(db, user.id, 'n', 'N')).rejects.toThrow('Forbidden');
  });
  it('limits depth, moves subtrees and keeps parents in one menu', async () => {
    const m1 = (await createMenu(db, boss, 'One', 'ONE')).id;
    const m2 = (await createMenu(db, boss, 'Two', 'TWO')).id;
    const a = await link(m1); const b = await link(m1, a.id); const c = await link(m1, b.id);
    await expect(link(m1, c.id)).rejects.toThrow('levels');
    await expect(link(m1, missing)).rejects.toThrow('Parent not found');
    await expect(link(m2, a.id)).rejects.toThrow('another menu');
    await expect(updateItem(db, boss, a.id, { parentId: c.id })).rejects.toThrow('Circular');
    const top = await link(m2); const second = await link(m2, top.id);
    await expect(updateItem(db, boss, a.id, { menuId: m2, parentId: top.id })).rejects.toThrow('levels');
    await expect(updateItem(db, boss, b.id, { menuId: m2, parentId: second.id })).rejects.toThrow('levels');
    await expect(updateItem(db, boss, a.id, { parentId: top.id })).rejects.toThrow('another menu');
    await expect(db.navigationItem.update({ where: { id: a.id }, data: { menuId: m2 } })).rejects.toThrow('another menu');
    await updateItem(db, boss, a.id, { menuId: m2 });
    expect(await db.navigationItem.count({ where: { id: { in: [a.id, b.id, c.id] }, menuId: m2 } })).toBe(3);
    await expect(createItem(db, boss, { menuId: m1, label: 'x', type: 'EXTERNAL_URL', url: 'javascript:alert(1)' })).rejects.toThrow('Invalid URL');
  });
});

describe('height', () => {
  it('stops on corrupted cyclic data', () => {
    expect(() => height([{ id: 'a', parentId: 'b' }, { id: 'b', parentId: 'a' }], 'a')).toThrow('Circular');
  });
});
