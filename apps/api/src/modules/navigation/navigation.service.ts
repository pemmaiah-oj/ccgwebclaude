import { NavigationItemType, Prisma, PrismaClient } from '@prisma/client';
import { can, Permission } from '@cc/shared';
import { loadGrants } from '../../db/access';
import { audit } from '../../db/audit';
import { assertValidMenuParent, descendants } from '../../db/tree';

export interface ItemInput {
  menuId: string; label: string; type: NavigationItemType; parentId?: string | null;
  pageId?: string | null; url?: string | null; sortOrder?: number; isVisible?: boolean;
}
const FIELDS = ['menuId', 'label', 'type', 'parentId', 'pageId', 'url', 'sortOrder', 'isVisible'] as const;
const pick = (input: Partial<ItemInput>) =>
  Object.fromEntries(FIELDS.filter((k) => input[k] !== undefined).map((k) => [k, input[k]])) as Partial<ItemInput>;

async function need(tx: Prisma.TransactionClient, actorId: string, p: Permission) {
  if (!can(await loadGrants(tx, actorId), p)) throw new Error('Forbidden');
}
/** Blocks javascript: and protocol-relative links. */
function checkUrl(type: NavigationItemType, url?: string | null) {
  if (type === 'CUSTOM_URL' && !/^\/(?![/\\])[^\s\\]*$/.test(url ?? '')) throw new Error('Invalid URL');
  if (type === 'EXTERNAL_URL' && !/^https?:\/\/[^\s]+$/i.test(url ?? '')) throw new Error('Invalid URL');
}

/** New menus start inactive; activating one needs menus:publish. */
export const createMenu = (db: PrismaClient, actorId: string, name: string, location: string) =>
  db.$transaction(async (tx) => {
    await need(tx, actorId, 'menus:manage');
    const menu = await tx.navigationMenu.create({ data: { name, location, isActive: false } });
    await audit(tx, { actorId, action: 'menu.create', entityType: 'NavigationMenu', entityId: menu.id });
    return menu;
  });

export const setMenuActive = (db: PrismaClient, actorId: string, id: string, isActive: boolean) =>
  db.$transaction(async (tx) => {
    await need(tx, actorId, 'menus:publish');
    await audit(tx, { actorId, action: 'menu.update', entityType: 'NavigationMenu', entityId: id, changes: { isActive } });
    return tx.navigationMenu.update({ where: { id }, data: { isActive } });
  });

export const createItem = (db: PrismaClient, actorId: string, input: ItemInput) =>
  db.$transaction(async (tx) => {
    const data = pick(input) as ItemInput;
    await need(tx, actorId, 'menus:manage');
    checkUrl(data.type, data.url);
    await assertValidMenuParent(tx, data.menuId, null, data.parentId ?? null);
    const item = await tx.navigationItem.create({ data });
    await audit(tx, { actorId, action: 'menu.item.create', entityType: 'NavigationItem', entityId: item.id });
    return item;
  });

/** Also the move operation. Changing menu takes the subtree along. */
export const updateItem = (db: PrismaClient, actorId: string, id: string, input: Partial<ItemInput>) =>
  db.$transaction(async (tx) => {
    const data = pick(input);
    await need(tx, actorId, 'menus:manage');
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(727004)`;
    const old = await tx.navigationItem.findUniqueOrThrow({ where: { id } });
    const menuId = data.menuId ?? old.menuId;
    // A menu move without a new parent lands at the top level.
    const parentId = data.parentId !== undefined ? data.parentId : menuId === old.menuId ? old.parentId : null;
    checkUrl(data.type ?? old.type, data.url !== undefined ? data.url : old.url);
    if (menuId !== old.menuId || parentId !== old.parentId) await assertValidMenuParent(tx, menuId, id, parentId);
    const item = await tx.navigationItem.update({ where: { id }, data: { ...data, menuId, parentId } });
    if (menuId !== old.menuId) {
      const nodes = await tx.navigationItem.findMany({ select: { id: true, parentId: true } });
      await tx.navigationItem.updateMany({ where: { id: { in: descendants(nodes, id) } }, data: { menuId } });
    }
    await audit(tx, { actorId, action: 'menu.item.update', entityType: 'NavigationItem', entityId: id, changes: { fields: Object.keys(data) } });
    return item;
  });
