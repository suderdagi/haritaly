-- Profiles and the feed read a person's places newest first. The new index serves those reads and
-- every lookup by owner alone, so the old single-column index on "userId" is no longer needed.

-- DropIndex
DROP INDEX "Place_userId_idx";

-- CreateIndex
CREATE INDEX "Place_userId_createdAt_idx" ON "Place"("userId", "createdAt");
