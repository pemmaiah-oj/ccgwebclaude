
import {
  Inject,
  Injectable,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';

import { PrismaClient } from '@prisma/client';
import { hash, verify, argon2id } from 'argon2';
import { createHash, randomBytes } from 'node:crypto';
import { audit } from '../../db/audit';

const SESSION_DURATION_MS = 8 * 60 * 60 * 1000;
const MAX_FAILED_LOGINS = 5;
const LOCK_DURATION_MS = 15 * 60 * 1000;

const hashToken = (token: string) =>
  createHash('sha256').update(token).digest('hex');

@Injectable()
export class AuthService {
  constructor(
    @Inject('DATABASE')
    private readonly db: PrismaClient,
  ) {}

  // LOGIN
  async login(email: string, password: string) {
    const normalizedEmail = email.trim().toLowerCase();

    const user = await this.db.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (!user || user.status !== 'ACTIVE') {
      throw new UnauthorizedException('Invalid email or password');
    }

    const now = new Date();

    if (user.lockedUntil && user.lockedUntil > now) {
      throw new UnauthorizedException(
        'Account temporarily locked. Try again later.',
      );
    }

    let passwordValid = false;

    try {
      passwordValid = await verify(user.passwordHash, password);
    } catch {
      passwordValid = false;
    }

    if (!passwordValid) {
      await this.db.$transaction(async (tx) => {
        const updated = await tx.user.update({
          where: { id: user.id },
          data: {
            failedLogins: { increment: 1 },
          },
        });

        if (updated.failedLogins >= MAX_FAILED_LOGINS) {
          await tx.user.update({
            where: { id: user.id },
            data: {
              lockedUntil: new Date(Date.now() + LOCK_DURATION_MS),
            },
          });
        }

        await audit(tx, {
          actorId: user.id,
          action: 'login.failure',
          entityType: 'User',
          entityId: user.id,
        });
      });

      throw new UnauthorizedException('Invalid email or password');
    }

    const token = randomBytes(32).toString('base64url');
    const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);

    await this.db.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: user.id },
        data: {
          failedLogins: 0,
          lockedUntil: null,
        },
      });

      await tx.session.create({
        data: {
          userId: user.id,
          tokenHash: hashToken(token),
          expiresAt,
        },
      });

      await audit(tx, {
        actorId: user.id,
        action: 'login.success',
        entityType: 'User',
        entityId: user.id,
      });
    });

    return {
      token,
      expiresAt,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        mustChangePassword: user.mustChangePassword,
      },
    };
  }

  // LOGOUT
  async logout(token: string) {
    const tokenHash = hashToken(token);

    const session = await this.db.session.findUnique({
      where: { tokenHash },
    });

    if (!session || session.revokedAt || session.expiresAt <= new Date()) {
      return;
    }

    await this.db.$transaction(async (tx) => {
      await tx.session.update({
        where: { id: session.id },
        data: { revokedAt: new Date() },
      });

      await audit(tx, {
        actorId: session.userId,
        action: 'session.revoke',
        entityType: 'Session',
        entityId: session.id,
      });
    });
  }

  // GET CURRENT USER
  async getCurrentUser(token: string) {
    const session = await this.db.session.findUnique({
      where: { tokenHash: hashToken(token) },
      include: {
        user: {
          include: {
            roles: {
              include: {
                role: {
                  include: {
                    permissions: {
                      include: { permission: true },
                    },
                  },
                },
              },
            },
          },
        },
      },
    });

    if (
      !session ||
      session.revokedAt ||
      session.expiresAt <= new Date() ||
      session.user.status !== 'ACTIVE'
    ) {
      throw new UnauthorizedException('Session is invalid or expired');
    }

    return {
      id: session.user.id,
      name: session.user.name,
      email: session.user.email,
      mustChangePassword: session.user.mustChangePassword,
      roles: session.user.roles.map((userRole) => ({
        name: userRole.role.name,
        departmentId: userRole.departmentId,
        permissions: userRole.role.permissions.map(
          (item) => item.permission.code,
        ),
      })),
    };
  }

  // CHANGE PASSWORD
  async changePassword(
    token: string,
    currentPassword: string,
    newPassword: string,
  ) {
    if (currentPassword === newPassword) {
      throw new BadRequestException(
        'New password must be different from current password',
      );
    }

    const session = await this.db.session.findUnique({
      where: {
        tokenHash: hashToken(token),
      },
      include: {
        user: true,
      },
    });

    if (
      !session ||
      session.revokedAt ||
      session.expiresAt <= new Date() ||
      session.user.status !== 'ACTIVE'
    ) {
      throw new UnauthorizedException('Session is invalid or expired');
    }

    const passwordValid = await verify(
      session.user.passwordHash,
      currentPassword,
    );

    if (!passwordValid) {
      throw new UnauthorizedException('Current password is incorrect');
    }

    const newPasswordHash = await hash(newPassword, {
      type: argon2id,
    });

    await this.db.$transaction(async (tx) => {
      await tx.user.update({
        where: {
          id: session.userId,
        },
        data: {
          passwordHash: newPasswordHash,
          mustChangePassword: false,
          failedLogins: 0,
          lockedUntil: null,
        },
      });

      await tx.session.updateMany({
        where: {
          userId: session.userId,
          id: { not: session.id },
          revokedAt: null,
        },
        data: {
          revokedAt: new Date(),
        },
      });

      await audit(tx, {
        actorId: session.userId,
        action: 'password.change',
        entityType: 'User',
        entityId: session.userId,
      });
    });

    return {
      success: true,
      message: 'Password changed successfully',
    };
  }
}
