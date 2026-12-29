CREATE TYPE "PageStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'SCHEDULED', 'ARCHIVED');
CREATE TYPE "NavigationItemType" AS ENUM ('PAGE', 'CUSTOM_URL', 'EXTERNAL_URL');
CREATE TABLE "Page" (
  "id" UUID NOT NULL,
  "title" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "parentId" UUID,
  "departmentId" UUID,
  "content" JSONB NOT NULL,
  "status" "PageStatus" NOT NULL DEFAULT 'DRAFT',
  "seoTitle" TEXT,
  "seoDescription" TEXT,
  "seoKeywords" TEXT[],
  "featuredImageRef" TEXT,
  "createdById" UUID NOT NULL,
  "updatedById" UUID NOT NULL,
  "publishedRevisionId" UUID,
  "publishedAt" TIMESTAMP(3),
  "scheduledAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Page_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "Page_not_own_parent" CHECK ("parentId" <> "id"),
  CONSTRAINT "Page_status_dates" CHECK (("status" <> 'SCHEDULED' OR "scheduledAt" IS NOT NULL) AND ("status" <> 'PUBLISHED' OR "publishedAt" IS NOT NULL))
);
CREATE TABLE "PageRevision" (
  "id" UUID NOT NULL,
  "pageId" UUID NOT NULL,
  "number" INTEGER NOT NULL,
  "title" TEXT NOT NULL,
  "content" JSONB NOT NULL,
  "seoTitle" TEXT,
  "seoDescription" TEXT,
  "seoKeywords" TEXT[],
  "editorId" UUID NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "PageRevision_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "PageTemplate" (
  "id" UUID NOT NULL,
  "name" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "description" TEXT,
  "layout" JSONB NOT NULL,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "PageTemplate_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "NavigationMenu" (
  "id" UUID NOT NULL,
  "name" TEXT NOT NULL,
  "location" TEXT NOT NULL,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "NavigationMenu_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "NavigationItem" (
  "id" UUID NOT NULL,
  "menuId" UUID NOT NULL,
  "parentId" UUID,
  "pageId" UUID,
  "label" TEXT NOT NULL,
  "url" TEXT,
  "type" "NavigationItemType" NOT NULL,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "isVisible" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "NavigationItem_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "NavigationItem_not_own_parent" CHECK ("parentId" <> "id"),
  CONSTRAINT "NavigationItem_target" CHECK (CASE WHEN "type" = 'PAGE' THEN "pageId" IS NOT NULL AND "url" IS NULL ELSE "pageId" IS NULL AND "url" IS NOT NULL END)
);
CREATE UNIQUE INDEX "Page_slug_key" ON "Page"("slug");
CREATE UNIQUE INDEX "Page_publishedRevisionId_key" ON "Page"("publishedRevisionId");
CREATE INDEX "Page_parentId_idx" ON "Page"("parentId");
CREATE INDEX "Page_departmentId_idx" ON "Page"("departmentId");
CREATE INDEX "Page_status_scheduledAt_idx" ON "Page"("status", "scheduledAt");
CREATE INDEX "Page_createdById_idx" ON "Page"("createdById");
CREATE INDEX "Page_updatedById_idx" ON "Page"("updatedById");
CREATE UNIQUE INDEX "PageRevision_pageId_number_key" ON "PageRevision"("pageId", "number");
CREATE INDEX "PageRevision_editorId_idx" ON "PageRevision"("editorId");
CREATE UNIQUE INDEX "PageTemplate_slug_key" ON "PageTemplate"("slug");
CREATE UNIQUE INDEX "NavigationMenu_location_key" ON "NavigationMenu"("location");
CREATE INDEX "NavigationItem_menuId_parentId_sortOrder_idx" ON "NavigationItem"("menuId", "parentId", "sortOrder");
CREATE INDEX "NavigationItem_parentId_idx" ON "NavigationItem"("parentId");
CREATE INDEX "NavigationItem_pageId_idx" ON "NavigationItem"("pageId");
ALTER TABLE "Page" ADD CONSTRAINT "Page_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "Page"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Page" ADD CONSTRAINT "Page_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "Department"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Page" ADD CONSTRAINT "Page_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Page" ADD CONSTRAINT "Page_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Page" ADD CONSTRAINT "Page_publishedRevisionId_fkey" FOREIGN KEY ("publishedRevisionId") REFERENCES "PageRevision"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PageRevision" ADD CONSTRAINT "PageRevision_pageId_fkey" FOREIGN KEY ("pageId") REFERENCES "Page"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PageRevision" ADD CONSTRAINT "PageRevision_editorId_fkey" FOREIGN KEY ("editorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "NavigationItem" ADD CONSTRAINT "NavigationItem_menuId_fkey" FOREIGN KEY ("menuId") REFERENCES "NavigationMenu"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "NavigationItem" ADD CONSTRAINT "NavigationItem_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "NavigationItem"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "NavigationItem" ADD CONSTRAINT "NavigationItem_pageId_fkey" FOREIGN KEY ("pageId") REFERENCES "Page"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
