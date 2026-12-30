/*
  Warnings:

  - You are about to drop the column `created_by` on the `products` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "products" DROP CONSTRAINT "products_created_by_fkey";

-- AlterTable
ALTER TABLE "products" DROP COLUMN "created_by",
ADD COLUMN     "businessUserId" BIGINT;

-- AddForeignKey
ALTER TABLE "products" ADD CONSTRAINT "products_businessUserId_fkey" FOREIGN KEY ("businessUserId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;
