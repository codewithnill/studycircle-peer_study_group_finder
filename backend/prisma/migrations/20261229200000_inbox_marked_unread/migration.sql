-- remembers that a member marked a group chat as unread by hand.
ALTER TABLE "group_members" ADD COLUMN "marked_unread" BOOLEAN NOT NULL DEFAULT false;
