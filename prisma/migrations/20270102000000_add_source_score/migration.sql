-- CreateEnum
CREATE TYPE "ScoreUnit" AS ENUM ('LIKES', 'STOCKS', 'POINTS', 'STARS_TODAY');

-- AlterTable
ALTER TABLE "Article" ADD COLUMN     "scoreUnit" "ScoreUnit",
ADD COLUMN     "sourceScore" INTEGER;

