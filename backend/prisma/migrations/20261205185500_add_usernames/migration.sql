-- Usernames let people find and recognize each other without seeing email addresses
ALTER TABLE "User" ADD COLUMN "username" VARCHAR(20);

-- Every existing account gets one made from its name ("Sude Erdağı" -> "sudeerdagi"),
-- with a number added when it is taken. The owner can change it in the app.
DO $$
DECLARE
  account RECORD;
  base TEXT;
  candidate TEXT;
  n INT;
BEGIN
  FOR account IN SELECT "id", "firstName", "lastName" FROM "User" ORDER BY "id" LOOP
    base := lower(translate(coalesce(account."firstName", '') || coalesce(account."lastName", ''),
      'çğıİöşüÇĞÖŞÜâîûÂÎÛ', 'cgiiosucgosuaiuaiu'));
    base := left(regexp_replace(base, '[^a-z0-9]', '', 'g'), 16);
    IF length(base) < 3 THEN
      base := 'haritaly';
    END IF;
    candidate := base;
    n := 1;
    WHILE EXISTS (SELECT 1 FROM "User" WHERE "username" = candidate) LOOP
      n := n + 1;
      candidate := base || n;
    END LOOP;
    UPDATE "User" SET "username" = candidate WHERE "id" = account."id";
  END LOOP;
END $$;

ALTER TABLE "User" ALTER COLUMN "username" SET NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "User_username_key" ON "User"("username");
