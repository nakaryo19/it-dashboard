-- AlterTable
ALTER TABLE "Article" ADD COLUMN     "watchTerms" TEXT[] DEFAULT ARRAY[]::TEXT[];
