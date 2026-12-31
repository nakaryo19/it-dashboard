-- AlterTable
ALTER TABLE "Article" ADD COLUMN     "firstSeenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "lastSeenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "sortAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- 既存の記事の初期値。lastSeenAt は取得の upsert で進む updatedAt を使う
UPDATE "Article" SET
  "firstSeenAt" = "createdAt",
  "lastSeenAt" = "updatedAt",
  "sortAt" = COALESCE("publishedAt", "createdAt");
