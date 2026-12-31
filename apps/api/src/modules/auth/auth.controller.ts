
import {
  Body,
  Controller,
  Get,
  Post,
  Req,
  Res,
  UnauthorizedException,
} from '@nestjs/common';

import { Request, Response } from 'express';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { ChangePasswordDto } from './dto/change-password.dto';

const COOKIE_NAME = 'cc_session';
const SESSION_DURATION_MS = 8 * 60 * 60 * 1000;

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict' as const,
  path: '/api/v1',
};

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  // LOGIN
  @Post('login')
  async login(
    @Body() body: LoginDto,
    @Res({ passthrough: true }) response: Response,
  ) {
    const result = await this.authService.login(
      body.email,
      body.password,
    );

    response.cookie(COOKIE_NAME, result.token, {
      ...cookieOptions,
      maxAge: SESSION_DURATION_MS,
    });

    return {
      success: true,
      expiresAt: result.expiresAt,
      user: result.user,
    };
  }

  // LOGOUT
  @Post('logout')
  async logout(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const token = request.cookies?.[COOKIE_NAME];

    if (token) {
      await this.authService.logout(token);
    }

    response.clearCookie(COOKIE_NAME, cookieOptions);

    return {
      success: true,
      message: 'Logged out successfully',
    };
  }

  // GET CURRENT USER
  @Get('me')
  async me(@Req() request: Request) {
    const token = request.cookies?.[COOKIE_NAME];

    if (!token || typeof token !== 'string') {
      throw new UnauthorizedException('Authentication required');
    }

    return this.authService.getCurrentUser(token);
  }

  // CHANGE PASSWORD
  @Post('change-password')
  async changePassword(
    @Req() request: Request,
    @Body() body: ChangePasswordDto,
  ) {
    const token = request.cookies?.[COOKIE_NAME];

    if (!token || typeof token !== 'string') {
      throw new UnauthorizedException('Authentication required');
    }

    return this.authService.changePassword(
      token,
      body.currentPassword,
      body.newPassword,
    );
  }
}
