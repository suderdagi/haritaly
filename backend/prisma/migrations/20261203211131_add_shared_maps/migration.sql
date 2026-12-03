-- Shared city maps: a city map its owner made into a public web page, reachable by a random link.

-- CreateTable
CREATE TABLE "SharedMap" (
    "id" SERIAL NOT NULL,
    "slug" VARCHAR(16) NOT NULL,
    "userId" INTEGER NOT NULL,
    "city" VARCHAR(80) NOT NULL,
    "language" VARCHAR(5) NOT NULL DEFAULT 'en',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SharedMap_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "SharedMap_slug_key" ON "SharedMap"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "SharedMap_userId_city_key" ON "SharedMap"("userId", "city");

-- AddForeignKey
ALTER TABLE "SharedMap" ADD CONSTRAINT "SharedMap_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

