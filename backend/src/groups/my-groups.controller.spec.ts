// import: the type of the logged-in person, so the fake person below has the right shape.
import { AuthUser } from '../auth/decorators/current-user.decorator';
// import: the controller under test.
import { MyGroupsController } from './my-groups.controller';
// import: the service type. a small fake stands in for it.
import { MyGroupsService } from './my-groups.service';

// "describe" groups the tests for one thing. here: the "my groups" controller.
describe('MyGroupsController', () => {
  // safety: the controller passes only the id from the login, so a person can never ask for someone else's groups.
  it('passes the logged-in id and the query to the service', async () => {
    // the fake service method, kept in its own variable (lint rule "unbound-method").
    const listMyGroups = jest.fn().mockResolvedValue('my groups');
    const controller = new MyGroupsController({ listMyGroups } as unknown as MyGroupsService);
    const query = { page: '2' };

    await expect(controller.listMyGroups({ userId: 7 } as AuthUser, query)).resolves.toBe('my groups');

    expect(listMyGroups).toHaveBeenCalledWith(7, query);
  });
});
