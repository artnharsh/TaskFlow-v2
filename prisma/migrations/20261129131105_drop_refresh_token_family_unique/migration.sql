-- DropIndex
DROP INDEX "refresh_tokens_family_key";

-- CreateIndex
CREATE INDEX "idx_refresh_tokens_family" ON "refresh_tokens"("family");
