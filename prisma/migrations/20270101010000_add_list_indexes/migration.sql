-- CreateIndex
CREATE INDEX "Article_sortAt_id_idx" ON "Article"("sortAt" DESC, "id" DESC);

-- CreateIndex
CREATE INDEX "Article_sourceType_lastSeenAt_idx" ON "Article"("sourceType", "lastSeenAt");

