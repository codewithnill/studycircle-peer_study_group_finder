// borrows the fixed words and the type tools from the generated client, so no word is typed by hand.
import { GroupMemberStatus, Prisma, UserStatus } from '../generated/prisma/client';

// the one rule for "who counts as a member". the member list and every member count use it,
// so the number on a card always matches the list behind it.
// a person counts when the membership is active and the account is active and not deleted.
// safety: a suspended or deleted account stays hidden from every view.
export const VISIBLE_MEMBER_WHERE = {
  status: GroupMemberStatus.active,
  user: { status: UserStatus.active, deletedAt: null },
} satisfies Prisma.GroupMemberWhereInput;
