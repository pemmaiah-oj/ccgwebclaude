import { Prisma } from '@prisma/client';

export type AuditAction = 'user.create' | 'user.disable' | 'role.assign' | 'role.remove' | 'permission.change'
  | 'login.success' | 'login.failure' | 'password.change' | 'session.revoke'
  | 'page.create' | 'page.update' | 'page.publish' | 'menu.create' | 'menu.update' | 'menu.item.create' | 'menu.item.update';
const SECRET = /password|token|secret|totp|cookie/i;
const redact = (v: unknown): unknown =>
  Array.isArray(v) ? v.map(redact)
  : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, SECRET.test(k) ? '[redacted]' : redact(x)]))
  : v;

export const audit = (tx: Prisma.TransactionClient, e: { actorId?: string; action: AuditAction; entityType: string; entityId?: string; changes?: object; ip?: string }) =>
  tx.auditLog.create({ data: { ...e, changes: e.changes && (redact(e.changes) as Prisma.InputJsonObject) } });
