
import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Permission } from '@cc/shared';
import { AuthenticatedRequest } from './auth.guard';
import { PERMISSIONS_KEY } from './permissions.decorator';

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required =
      this.reflector.getAllAndOverride<Permission[]>(
        PERMISSIONS_KEY,
        [context.getHandler(), context.getClass()],
      ) ?? [];

    if (required.length === 0) return true;

    const request = context
      .switchToHttp()
      .getRequest<AuthenticatedRequest>();

    if (!request.user) {
      throw new ForbiddenException('Authenticated user required');
    }

    const heldPermissions = new Set(
      request.user.roles.flatMap((role) => role.permissions),
    );

    const allowed = required.every((permission) =>
      heldPermissions.has(permission),
    );

    if (!allowed) {
      throw new ForbiddenException('Insufficient permissions');
    }

    // Resource-level department access is enforced by the
    // existing CMS service using the actual database resource.
    return true;
  }
}
