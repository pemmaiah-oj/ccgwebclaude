
import {
  Body,
  Controller,
  Get,
  Inject,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';

import {
  PrismaClient,
  NavigationItemType,
} from '@prisma/client';

import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
} from 'class-validator';

import {
  AuthGuard,
  AuthenticatedRequest,
} from '../auth/auth.guard';

import {
  createMenu,
  setMenuActive,
  createItem,
  updateItem,
  getMenus,
  getMenu,
  getPublicNavigation,
  ItemInput,
} from './navigation.service';

class CreateMenuDto {
  @IsString()
  @MaxLength(100)
  name!: string;

  @IsString()
  @MaxLength(100)
  location!: string;
}

class SetMenuActiveDto {
  @IsBoolean()
  isActive!: boolean;
}

class CreateNavigationItemDto {
  @IsUUID()
  menuId!: string;

  @IsString()
  @MaxLength(150)
  label!: string;

  @IsEnum(NavigationItemType)
  type!: NavigationItemType;

  @IsOptional()
  @IsUUID()
  parentId?: string | null;

  @IsOptional()
  @IsUUID()
  pageId?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(2048)
  url?: string | null;

  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;

  @IsOptional()
  @IsBoolean()
  isVisible?: boolean;
}

class UpdateNavigationItemDto {
  @IsOptional()
  @IsUUID()
  menuId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  label?: string;

  @IsOptional()
  @IsEnum(NavigationItemType)
  type?: NavigationItemType;

  @IsOptional()
  @IsUUID()
  parentId?: string | null;

  @IsOptional()
  @IsUUID()
  pageId?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(2048)
  url?: string | null;

  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;

  @IsOptional()
  @IsBoolean()
  isVisible?: boolean;
}

/**
 * Protected navigation administration endpoints.
 */
@Controller('navigation')
@UseGuards(AuthGuard)
export class NavigationController {
  constructor(
    @Inject('DATABASE')
    private readonly db: PrismaClient,
  ) {}

  // List all menus for CMS administrators.
  @Get('menus')
  async getMenus() {
    return getMenus(this.db);
  }

  // Get one menu and its items.
  @Get('menus/:id')
  async getMenu(
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return getMenu(this.db, id);
  }

  // Create a new navigation menu.
  @Post('menus')
  async createMenu(
    @Req() request: AuthenticatedRequest,
    @Body() body: CreateMenuDto,
  ) {
    return createMenu(
      this.db,
      request.user!.id,
      body.name,
      body.location,
    );
  }

  // Activate or deactivate a navigation menu.
  @Patch('menus/:id/active')
  async setMenuActive(
    @Req() request: AuthenticatedRequest,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: SetMenuActiveDto,
  ) {
    return setMenuActive(
      this.db,
      request.user!.id,
      id,
      body.isActive,
    );
  }

  // Create a navigation item.
  @Post('items')
  async createItem(
    @Req() request: AuthenticatedRequest,
    @Body() body: CreateNavigationItemDto,
  ) {
    return createItem(
      this.db,
      request.user!.id,
      body as ItemInput,
    );
  }

  // Update or move an existing navigation item.
  @Patch('items/:id')
  async updateItem(
    @Req() request: AuthenticatedRequest,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: UpdateNavigationItemDto,
  ) {
    return updateItem(
      this.db,
      request.user!.id,
      id,
      body as Partial<ItemInput>,
    );
  }
}

/**
 * Public navigation endpoint.
 * No administrator login is required.
 */
@Controller('navigation')
export class PublicNavigationController {
  constructor(
    @Inject('DATABASE')
    private readonly db: PrismaClient,
  ) {}

  @Get('public/:location')
  async getPublicNavigation(
    @Param('location') location: string,
  ) {
    return getPublicNavigation(
      this.db,
      location,
    );
  }
}
