import { describe, expect, it } from 'vitest';
import { can, canGrant, canManageRole, Grant, ROLES } from './index';

const g = (role: string, departmentId?: string): Grant[] => [{ role, permissions: ROLES[role], departmentId }];
describe('access rules', () => {
  it('isolates departments', () => {
    const d = g('Department Editor', 'physics');
    expect(can(d, 'pages:edit', 'physics')).toBe(true);
    expect(can(d, 'pages:edit', 'commerce')).toBe(false);
    expect(can(d, 'pages:edit')).toBe(false);
  });
  it('denies a department editor with no department', () => {
    expect(can(g('Department Editor'), 'pages:edit', 'physics')).toBe(false);
  });
  it('blocks escalation', () => {
    expect(canGrant(g('Department Editor', 'physics'), ['pages:edit'])).toBe(false);
    expect(canManageRole(g('Admin'), [], 'Admin', ROLES.Admin)).toBe(false);
    expect(canManageRole(g('Admin'), ['Super Admin'], 'Editor', ROLES.Editor)).toBe(false);
    expect(canManageRole(g('Admin'), [], 'Editor', ROLES.Editor)).toBe(true);
    expect(canManageRole(g('Editor'), [], 'Editor', ROLES.Editor)).toBe(false);
  });
  it('limits the new CMS permissions', () => {
    for (const p of ['pages:delete', 'pages:manage', 'templates:manage', 'menus:publish'] as const) {
      expect(ROLES.Editor).not.toContain(p);
      expect(ROLES['Department Editor']).not.toContain(p);
    }
    expect(ROLES['Department Editor']).not.toContain('revisions:restore');
    expect(ROLES.Admin).not.toContain('roles:manage');
  });
});
