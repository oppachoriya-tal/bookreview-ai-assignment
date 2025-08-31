-- AlterTable
ALTER TABLE "books" ALTER COLUMN "genre" DROP NOT NULL;

-- AlterTable
ALTER TABLE "reviews" ADD COLUMN     "deletedAt" TIMESTAMP(3),
ALTER COLUMN "comment" DROP NOT NULL;
