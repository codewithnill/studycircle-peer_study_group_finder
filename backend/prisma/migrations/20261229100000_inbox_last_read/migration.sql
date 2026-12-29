-- AlterTable
ALTER TABLE "group_members" ADD COLUMN     "last_read_message_id" BIGINT;

-- Messages that already exist count as read, so no one starts with a large unread number.
UPDATE "group_members"
SET "last_read_message_id" = (
    SELECT MAX("messages"."id") FROM "messages" WHERE "messages"."group_id" = "group_members"."group_id"
);
