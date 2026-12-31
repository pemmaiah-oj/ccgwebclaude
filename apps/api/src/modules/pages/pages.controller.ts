
import {
  Body,
  Controller,
  Inject,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';

import { PrismaClient } from '@prisma/client';
import { IsArray, IsObject, IsOptional, IsString, IsUUID } from 'class-validator';

import { AuthGuard, AuthenticatedRequest } from '../auth/auth.guard';
import { createPage, updatePage, publishPage, PageInput } from './pages.service';
import { Req } from '@nestjs/common';

class CreatePageDto {
  @IsString()
  title!: string;

  @IsString()
  slug!: string;

  @IsObject()
  content!: Record<string, unknown>;

  @IsOptional()
  @IsUUID()
  parentId?: string | null;

  @IsOptional()
  @IsUUID()
  departmentId?: string | null;

  @IsOptional()
  @IsString()
  seoTitle?: string | null;

  @IsOptional()
  @IsString()
  seoDescription?: string | null;

  @IsOptional()
  @IsArray()
  seoKeywords?: string[];

  @IsOptional()
  @IsString()
  featuredImageRef?: string | null;
}

class UpdatePageDto {
  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  slug?: string;

  @IsOptional()
  @IsObject()
  content?: Record<string, unknown>;

  @IsOptional()
  @IsUUID()
  parentId?: string | null;

  @IsOptional()
  @IsUUID()
  departmentId?: string | null;

  @IsOptional()
  @IsString()
  seoTitle?: string | null;

  @IsOptional()
  @IsString()
  seoDescription?: string | null;

  @IsOptional()
  @IsArray()
  seoKeywords?: string[];

  @IsOptional()
  @IsString()
  featuredImageRef?: string | null;
}

class PublishPageDto {
  @IsUUID()
  revisionId!: string;
}

@Controller('pages')
@UseGuards(AuthGuard)
export class PagesController {
  constructor(
    @Inject('DATABASE')
    private readonly db: PrismaClient,
  ) {}

  @Post()
  async create(
    @Req() request: AuthenticatedRequest,
    @Body() body: CreatePageDto,
  ) {
    return createPage(
      this.db,
      request.user!.id,
      body as PageInput,
    );
  }

  @Patch(':id')
  async update(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() body: UpdatePageDto,
  ) {
    return updatePage(
      this.db,
      request.user!.id,
      id,
      body as Partial<PageInput>,
    );
  }

  @Post(':id/publish')
  async publish(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() body: PublishPageDto,
  ) {
    return publishPage(
      this.db,
      request.user!.id,
      id,
      body.revisionId,
    );
  }
}
