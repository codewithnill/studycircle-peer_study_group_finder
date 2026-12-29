-- remembers when a member pinned a group chat. an empty value means "not pinned".
ALTER TABLE "group_members" ADD COLUMN "pinned_at" TIMESTAMPTZ(6);
