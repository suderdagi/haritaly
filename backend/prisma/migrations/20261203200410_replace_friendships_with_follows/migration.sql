-- Friendships become follows. People see the shared places of those they follow, and a follow
-- waits for approval unless the followed account is public. Every account starts private, so
-- nobody's places become visible to anyone new.

-- CreateEnum
CREATE TYPE "FollowStatus" AS ENUM ('PENDING', 'ACCEPTED');

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "isPublic" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "Follow" (
    "followerId" INTEGER NOT NULL,
    "followedId" INTEGER NOT NULL,
    "status" "FollowStatus" NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Follow_pkey" PRIMARY KEY ("followerId","followedId")
);

-- CreateIndex
CREATE INDEX "Follow_followedId_status_idx" ON "Follow"("followedId", "status");

-- AddForeignKey
ALTER TABLE "Follow" ADD CONSTRAINT "Follow_followerId_fkey" FOREIGN KEY ("followerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Follow" ADD CONSTRAINT "Follow_followedId_fkey" FOREIGN KEY ("followedId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Friends become two people who follow each other
INSERT INTO "Follow" ("followerId", "followedId", "status", "createdAt", "updatedAt")
SELECT "senderId", "receiverId", 'ACCEPTED'::"FollowStatus", "createdAt", "updatedAt" FROM "Friendship" WHERE "status" = 'ACCEPTED'
UNION ALL
SELECT "receiverId", "senderId", 'ACCEPTED'::"FollowStatus", "createdAt", "updatedAt" FROM "Friendship" WHERE "status" = 'ACCEPTED'
ON CONFLICT DO NOTHING;

-- A friend request still waiting becomes a follow request. Declined requests are dropped.
INSERT INTO "Follow" ("followerId", "followedId", "status", "createdAt", "updatedAt")
SELECT "senderId", "receiverId", 'PENDING'::"FollowStatus", "createdAt", "updatedAt" FROM "Friendship" WHERE "status" = 'PENDING'
ON CONFLICT DO NOTHING;

-- DropTable
DROP TABLE "Friendship";

-- DropEnum
DROP TYPE "FriendshipStatus";
