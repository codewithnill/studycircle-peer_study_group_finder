-- AlterTable
ALTER TABLE "refresh_tokens" ADD COLUMN     "remember_me" BOOLEAN NOT NULL DEFAULT false;

-- Logins that already exist were all kept for 7 days, so they stay remembered.
UPDATE "refresh_tokens" SET "remember_me" = true;
