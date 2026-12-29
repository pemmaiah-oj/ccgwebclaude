import { describe, expect, it } from 'vitest';
import { can, canGrant, ROLES } from './index';

const dept = [{ permissions: ROLES['Department Editor'], departmentId: 'physics' }];
describe('access rules', () => {
  it('limits a department editor to their department', () => {
    expect(can(dept, 'pages:edit', 'physics')).toBe(true);
    expect(can(dept, 'pages:edit', 'commerce')).toBe(false);
    expect(can(dept, 'pages:edit')).toBe(false);
  });
  it('blocks publishing and escalation', () => {
    expect(can(dept, 'pages:publish', 'physics')).toBe(false);
    expect(canGrant(dept, ['pages:edit'])).toBe(false);
    expect(canGrant([{ permissions: ROLES.Admin }], ['roles:manage'])).toBe(false);
  });
});
