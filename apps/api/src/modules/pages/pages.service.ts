
import {
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';

import { Page, Prisma, PrismaClient } from '@prisma/client';
import { can, Permission } from '@cc/shared';
import { loadGrants } from '../../db/access';
import { audit } from '../../db/audit';
import { assertValidPageParent } from '../../db/tree';

export interface PageInput {
  title: string;
  slug: string;
  content: Prisma.InputJsonValue;
  parentId?: string | null;
  departmentId?: string | null;
  seoTitle?: string | null;
  seoDescription?: string | null;
  seoKeywords?: string[];
  featuredImageRef?: string | null;
}

const FIELDS = [
  'title',
  'slug',
  'content',
  'parentId',
  'departmentId',
  'seoTitle',
  'seoDescription',
  'seoKeywords',
  'featuredImageRef',
] as const;

/** Drops fields that callers are not allowed to modify directly. */
const pick = (input: Partial<PageInput>) =>
  Object.fromEntries(
    FIELDS
      .filter((key) => input[key] !== undefined)
      .map((key) => [key, input[key]]),
  ) as Partial<PageInput>;

function need(
  grants: Awaited<ReturnType<typeof loadGrants>>,
  permission: Permission,
  departmentId?: string | null,
) {
  if (!can(grants, permission, departmentId)) {
    throw new ForbiddenException('Insufficient permissions');
  }
}

function checkSlug(slug?: string) {
  if (
    slug !== undefined &&
    !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)
  ) {
    throw new BadRequestException('Invalid page slug');
  }
}

/** A department-scoped user may only nest under a page of the same department. */
async function checkParentScope(
  tx: Prisma.TransactionClient,
  grants: Awaited<ReturnType<typeof loadGrants>>,
  permission: Permission,
  parentId?: string | null,
) {
  if (!parentId || can(grants, permission)) return;

  const parent = await tx.page.findUnique({
    where: { id: parentId },
  });

  need(grants, permission, parent?.departmentId);
}

async function revise(
  tx: Prisma.TransactionClient,
  page: Page,
  editorId: string,
) {
  const last = await tx.pageRevision.aggregate({
    where: { pageId: page.id },
    _max: { number: true },
  });

  return tx.pageRevision.create({
    data: {
      pageId: page.id,
      number: (last._max.number ?? 0) + 1,
      editorId,
      title: page.title,
      content: page.content as Prisma.InputJsonValue,
      seoTitle: page.seoTitle,
      seoDescription: page.seoDescription,
      seoKeywords: page.seoKeywords,
    },
  });
}

export const createPage = (
  db: PrismaClient,
  actorId: string,
  input: PageInput,
) =>
  db.$transaction(async (tx) => {
    const data = pick(input) as PageInput;

    const grants = await loadGrants(tx, actorId);

    need(grants, 'pages:create', data.departmentId);

    checkSlug(data.slug);

    await assertValidPageParent(
      tx,
      null,
      data.parentId ?? null,
    );

    await checkParentScope(
      tx,
      grants,
      'pages:create',
      data.parentId,
    );

    const page = await tx.page.create({
      data: {
        ...data,
        createdById: actorId,
        updatedById: actorId,
      },
    });

    await revise(tx, page, actorId);

    await audit(tx, {
      actorId,
      action: 'page.create',
      entityType: 'Page',
      entityId: page.id,
    });

    return page;
  });

/** Also the move operation: pass parentId (null for the top level). */
export const updatePage = (
  db: PrismaClient,
  actorId: string,
  id: string,
  input: Partial<PageInput>,
) =>
  db.$transaction(async (tx) => {
    const data = pick(input);

    await tx.$executeRaw`
      SELECT pg_advisory_xact_lock(727003)
    `;

    const old = await tx.page.findUniqueOrThrow({
      where: { id },
    });

    const grants = await loadGrants(tx, actorId);

    need(grants, 'pages:edit', old.departmentId);

    checkSlug(data.slug);

    const moved =
      data.parentId !== undefined &&
      data.parentId !== old.parentId;

    const moveDept =
      data.departmentId !== undefined &&
      data.departmentId !== old.departmentId;

    if (moveDept) {
      need(grants, 'pages:manage');
    }

    const renamed =
      data.slug !== undefined &&
      data.slug !== old.slug;

    if (
      (old.status === 'PUBLISHED' || old.status === 'SCHEDULED') &&
      (moved || renamed)
    ) {
      need(grants, 'pages:publish', old.departmentId);
    }

    if (moved) {
      await assertValidPageParent(
        tx,
        id,
        data.parentId ?? null,
      );

      await checkParentScope(
        tx,
        grants,
        'pages:edit',
        data.parentId,
      );
    }

    const page = await tx.page.update({
      where: { id },
      data: {
        ...data,
        updatedById: actorId,
      },
    });

    await revise(tx, page, actorId);

    await audit(tx, {
      actorId,
      action: 'page.update',
      entityType: 'Page',
      entityId: id,
      changes: {
        fields: Object.keys(data),
      },
    });

    return page;
  });

export const publishPage = (
  db: PrismaClient,
  actorId: string,
  id: string,
  revisionId: string,
) =>
  db.$transaction(async (tx) => {
    await tx.$executeRaw`
      SELECT pg_advisory_xact_lock(727003)
    `;

    const page = await tx.page.findUniqueOrThrow({
      where: { id },
    });

    const grants = await loadGrants(tx, actorId);

    need(grants, 'pages:publish', page.departmentId);

    const revision = await tx.pageRevision.findUnique({
      where: { id: revisionId },
    });

    if (revision?.pageId !== id) {
      throw new BadRequestException(
        'Revision does not belong to this page',
      );
    }

    await audit(tx, {
      actorId,
      action: 'page.publish',
      entityType: 'Page',
      entityId: id,
      changes: { revisionId },
    });

    return tx.page.update({
      where: { id },
      data: {
        status: 'PUBLISHED',
        publishedRevisionId: revisionId,
        publishedAt: new Date(),
        scheduledAt: null,
        updatedById: actorId,
      },
    });
  });
