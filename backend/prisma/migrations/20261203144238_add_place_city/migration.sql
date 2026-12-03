-- The city a place is in ("İstanbul", "Paris"), filled in by the app from the phone's geocoder.
-- Nullable: places saved before this get their city the next time their owner opens the app.

-- AlterTable
ALTER TABLE "Place" ADD COLUMN     "city" VARCHAR(80);

-- CreateIndex
CREATE INDEX "Place_userId_city_idx" ON "Place"("userId", "city");
