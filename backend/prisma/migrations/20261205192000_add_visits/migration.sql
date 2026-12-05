-- "Yine gittim": the times an owner went back to a place they saved
-- CreateTable
CREATE TABLE "Visit" (
    "id" SERIAL NOT NULL,
    "placeId" INTEGER NOT NULL,
    "visitedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Visit_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Visit_placeId_visitedAt_idx" ON "Visit"("placeId", "visitedAt");

-- AddForeignKey
ALTER TABLE "Visit" ADD CONSTRAINT "Visit_placeId_fkey" FOREIGN KEY ("placeId") REFERENCES "Place"("id") ON DELETE CASCADE ON UPDATE CASCADE;

