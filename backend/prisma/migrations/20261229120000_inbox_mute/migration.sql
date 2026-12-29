-- lets one member mute one group chat. an empty value means "not muted".
ALTER TABLE "group_members" ADD COLUMN "muted_at" TIMESTAMPTZ(6);
