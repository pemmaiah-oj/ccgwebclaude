import { Prisma } from '@prisma/client';

type Node = { id: string; parentId: string | null };

/** Returns the depth of parentId (root = 1). Throws on a cycle. */
function depthOf(nodes: Node[], id: string | null, parentId: string | null) {
  const byId = new Map(nodes.map((n) => [n.id, n.parentId]));
  const seen = new Set<string>(id ? [id] : []);
  let depth = 0;
  for (let cur = parentId; cur; cur = byId.get(cur) ?? null) {
    if (seen.has(cur)) throw new Error('Circular parent relationship');
    if (!byId.has(cur)) throw new Error('Parent not found');
    seen.add(cur);
    depth++;
  }
  return depth;
}
export function height(nodes: Node[], id: string, seen = new Set<string>()): number {
  if (seen.has(id)) throw new Error('Circular parent relationship');
  seen.add(id);
  return 1 + Math.max(0, ...nodes.filter((n) => n.parentId === id).map((n) => height(nodes, n.id, seen)));
}

/** Ids below id, parents before children. */
export function descendants(nodes: Node[], id: string) {
  const out: string[] = [];
  const seen = new Set([id]);
  for (let i = -1; i < out.length; i++) {
    const cur = i < 0 ? id : out[i];
    for (const n of nodes.filter((x) => x.parentId === cur))
      if (!seen.has(n.id)) { seen.add(n.id); out.push(n.id); }
  }
  return out;
}

// Call these inside the same transaction as the write. The lock serialises tree changes.
export async function assertValidPageParent(tx: Prisma.TransactionClient, id: string | null, parentId: string | null) {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(727003)`;
  depthOf(await tx.page.findMany({ select: { id: true, parentId: true } }), id, parentId);
}

export async function assertValidMenuParent(tx: Prisma.TransactionClient, menuId: string, id: string | null, parentId: string | null) {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(727004)`;
  const nodes = await tx.navigationItem.findMany({ select: { id: true, parentId: true, menuId: true } });
  if (parentId) {
    const parent = nodes.find((n) => n.id === parentId);
    if (!parent) throw new Error('Parent not found');
    if (parent.menuId !== menuId) throw new Error('Parent belongs to another menu');
  }
  if (depthOf(nodes, id, parentId) + (id ? height(nodes, id) : 1) > 3) throw new Error('Menus allow three levels');
}
