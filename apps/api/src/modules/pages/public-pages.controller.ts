
import {
  Controller,
  Get,
  Inject,
  Param,
} from '@nestjs/common';

import { PrismaClient } from '@prisma/client';

import { getPublishedPage } from './pages.service';

@Controller('public/pages')
export class PublicPagesController {
  constructor(
    @Inject('DATABASE')
    private readonly db: PrismaClient,
  ) {}

  /**
   * GET /api/v1/public/pages/:slug
   *
   * Public endpoint.
   * No authentication required.
   */
  @Get(':slug')
  async findPublishedPage(
    @Param('slug') slug: string,
  ) {
    return getPublishedPage(this.db, slug);
  }
}
