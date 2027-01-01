// borrows the fixed words, so the test uses the same ones as the app.
import { GroupMemberStatus, UserStatus } from '../generated/prisma/client';
// borrows the rule under test.
import { VISIBLE_MEMBER_WHERE } from './visible-member';
// borrows the two queries of the group page and the search cards.
import { GROUP_CARD_SELECT, GROUP_DETAILS_SELECT } from './groups.service';

// these tests keep the member count in step with the member list.
describe('visible member rule', () => {
  // the rule itself must ask for an active membership and a live account.
  it('counts only active memberships of active, not deleted accounts', () => {
    expect(VISIBLE_MEMBER_WHERE).toEqual({
      status: GroupMemberStatus.active,
      user: { status: UserStatus.active, deletedAt: null },
    });
  });

  // both group queries must count with this rule.
  it('is used by the group page count and the search card count', () => {
    expect(GROUP_DETAILS_SELECT._count.select.members.where).toBe(VISIBLE_MEMBER_WHERE);
    expect(GROUP_CARD_SELECT._count.select.members.where).toBe(VISIBLE_MEMBER_WHERE);
  });
});
