
import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
  ForbiddenException,
} from '@nestjs/common';

import { Request } from 'express';
import { AuthService } from './auth.service';

export type AuthenticatedRequest = Request & {
  user?: Awaited<ReturnType<AuthService['getCurrentUser']>>;
};

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly authService: AuthService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context
      .switchToHttp()
      .getRequest<AuthenticatedRequest>();

    const token = request.cookies?.cc_session;

    // Check authentication
    if (!token || typeof token !== 'string') {
      throw new UnauthorizedException('Authentication required');
    }

    // Validate session and retrieve user
    const user = await this.authService.getCurrentUser(token);

    // Enforce mandatory password change
    if (user.mustChangePassword) {
      throw new ForbiddenException(
        'You must change your password before accessing the CMS.',
      );
    }

    // Attach authenticated user to request
    request.user = user;

    return true;
  }
}
