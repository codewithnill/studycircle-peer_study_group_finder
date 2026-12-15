// import: the fixed role words from the generated client, so the fake logged-in person has a real role.
import { Role } from '../generated/prisma/client';
// import: the type of the logged-in person.
import { AuthUser } from '../auth/decorators/current-user.decorator';
// import: the service type. a small fake stands in for it.
import { GroupMembersService } from './group-members.service';
// import: the controller under test.
import { GroupMembersController } from './group-members.controller';

// "describe" groups the tests for one thing. here: the group members controller.
// the controller is thin, so these tests only check that each route passes the right values to the service.
// the rules themselves are tested in group-members.service.spec.ts and in the e2e tests.
describe('GroupMembersController', () => {
  // the logged-in person in every test.
  const user: AuthUser = { userId: 1, role: Role.student };

  // every fake service function, each kept in its own variable (lint rule "unbound-method").
  let listMembers: jest.Mock;
  let leaveGroup: jest.Mock;
  let removeMember: jest.Mock;
  let handOver: jest.Mock;
  // the controller under test.
  let controller: GroupMembersController;

  // "beforeEach" runs before every test, so each test starts with clean fakes.
  beforeEach(() => {
    listMembers = jest.fn().mockResolvedValue([]);
    leaveGroup = jest.fn().mockResolvedValue({ groupId: 12 });
    removeMember = jest.fn().mockResolvedValue({ groupId: 12 });
    handOver = jest.fn().mockResolvedValue({ groupId: 12 });
    controller = new GroupMembersController({
      listMembers,
      leaveGroup,
      removeMember,
      handOver,
    } as unknown as GroupMembersService);
  });

  // safety: in every route, the caller's id comes from the login (the user object), never from the address or the body.
  it('passes the group id and the logged-in id to listMembers', async () => {
    await expect(controller.listMembers(user, 12)).resolves.toEqual([]);
    expect(listMembers).toHaveBeenCalledWith(12, 1);
  });

  it('passes the group id and the logged-in id to leaveGroup', async () => {
    await expect(controller.leaveGroup(user, 12)).resolves.toEqual({ groupId: 12 });
    expect(leaveGroup).toHaveBeenCalledWith(12, 1);
  });

  it('passes the group id, the logged-in id, and the target id to removeMember', async () => {
    await expect(controller.removeMember(user, 12, 5)).resolves.toEqual({ groupId: 12 });
    expect(removeMember).toHaveBeenCalledWith(12, 1, 5);
  });

  it('passes the group id, the logged-in id, and the body to handOver', async () => {
    await expect(controller.handOver(user, 12, { newLeaderId: 5 })).resolves.toEqual({ groupId: 12 });
    expect(handOver).toHaveBeenCalledWith(12, 1, { newLeaderId: 5 });
  });
});
