ALTER TABLE "Role" ADD COLUMN "departmentScoped" BOOLEAN NOT NULL DEFAULT false;
UPDATE "Role" SET "departmentScoped" = true WHERE name = 'Department Editor';

-- Fails, without deleting anything, if duplicates already exist.
CREATE UNIQUE INDEX "UserRole_global_key" ON "UserRole"("userId","roleId") WHERE "departmentId" IS NULL;

CREATE FUNCTION check_role_scope() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF (SELECT "departmentScoped" FROM "Role" WHERE id = NEW."roleId") <> (NEW."departmentId" IS NOT NULL) THEN
    RAISE EXCEPTION 'Department assignment does not match the role scope';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER user_role_scope BEFORE INSERT OR UPDATE ON "UserRole" FOR EACH ROW EXECUTE FUNCTION check_role_scope();

CREATE FUNCTION keep_super_admin() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  PERFORM pg_advisory_xact_lock(727001);
  IF NOT EXISTS (SELECT 1 FROM "User" u JOIN "UserRole" ur ON ur."userId" = u.id
      JOIN "Role" r ON r.id = ur."roleId" WHERE r.name = 'Super Admin' AND u.status = 'ACTIVE') THEN
    RAISE EXCEPTION 'The last active Super Admin cannot be removed or disabled';
  END IF;
  RETURN NULL;
END $$;
CREATE TRIGGER super_admin_user AFTER UPDATE OF status ON "User" FOR EACH ROW
  WHEN (OLD.status = 'ACTIVE' AND NEW.status <> 'ACTIVE') EXECUTE FUNCTION keep_super_admin();
CREATE TRIGGER super_admin_role AFTER DELETE OR UPDATE ON "UserRole" FOR EACH ROW EXECUTE FUNCTION keep_super_admin();
CREATE TRIGGER super_admin_rename AFTER DELETE OR UPDATE OF name ON "Role" FOR EACH ROW
  WHEN (OLD.name = 'Super Admin') EXECUTE FUNCTION keep_super_admin();

-- Audit log protection: prevent updates, deletes and truncation.
CREATE FUNCTION audit_append_only() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'AuditLog is append-only';
END $$;

CREATE TRIGGER audit_no_change
BEFORE UPDATE OR DELETE OR TRUNCATE ON "AuditLog"
FOR EACH STATEMENT
EXECUTE FUNCTION audit_append_only();
