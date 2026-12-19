/*
  Warnings:

  - Added the required column `userId` to the `notebooks` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "notebooks" ADD COLUMN     "userId" TEXT NOT NULL;

-- AddForeignKey
ALTER TABLE "notebooks" ADD CONSTRAINT "notebooks_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
