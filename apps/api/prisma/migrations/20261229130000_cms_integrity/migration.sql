CREATE FUNCTION check_published_revision() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW."publishedRevisionId" IS NOT NULL AND NOT EXISTS (
      SELECT 1 FROM "PageRevision" WHERE id = NEW."publishedRevisionId" AND "pageId" = NEW.id) THEN
    RAISE EXCEPTION 'Published revision belongs to another page';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER page_published_revision BEFORE INSERT OR UPDATE OF "publishedRevisionId" ON "Page"
FOR EACH ROW EXECUTE FUNCTION check_published_revision();

CREATE FUNCTION keep_revision_page() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN RAISE EXCEPTION 'A revision cannot move to another page'; END $$;
CREATE TRIGGER revision_page_fixed BEFORE UPDATE OF "pageId" ON "PageRevision"
FOR EACH ROW WHEN (OLD."pageId" <> NEW."pageId") EXECUTE FUNCTION keep_revision_page();

-- Checked at commit, so a whole subtree can move in one transaction.
CREATE FUNCTION check_item_menu() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM "NavigationItem" c JOIN "NavigationItem" p ON p.id = c."parentId"
      WHERE (c.id = NEW.id OR p.id = NEW.id) AND c."menuId" <> p."menuId") THEN
    RAISE EXCEPTION 'Parent belongs to another menu';
  END IF;
  RETURN NULL;
END $$;
CREATE CONSTRAINT TRIGGER item_same_menu AFTER INSERT OR UPDATE ON "NavigationItem"
DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION check_item_menu();
