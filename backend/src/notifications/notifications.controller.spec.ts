// import: the type of the logged-in person, so the fake person below has the right shape.
import { AuthUser } from '../auth/decorators/current-user.decorator';
// import: the controller under test.
import { NotificationsController } from './notifications.controller';
// import: the service type. a small fake stands in for it, so these tests check only that the controller passes things on.
import { NotificationsService } from './notifications.service';

// the logged-in person in every test. only the id matters to the controller.
const USER = { userId: 7 } as AuthUser;

// "describe" groups the tests for one thing. here: the notifications controller.
describe('NotificationsController', () => {
  // every fake service method, each kept in its own variable (lint rule "unbound-method").
  let listMine: jest.Mock;
  let countUnread: jest.Mock;
  let markRead: jest.Mock;
  let markAllRead: jest.Mock;
  // the controller under test.
  let controller: NotificationsController;

  // "beforeEach" runs before every test, so each test starts with clean fakes.
  beforeEach(() => {
    listMine = jest.fn().mockResolvedValue('list');
    countUnread = jest.fn().mockResolvedValue('count');
    markRead = jest.fn().mockResolvedValue('read');
    markAllRead = jest.fn().mockResolvedValue('all read');

    controller = new NotificationsController({
      listMine,
      countUnread,
      markRead,
      markAllRead,
    } as unknown as NotificationsService);
  });

  // safety: every route uses only the id from the login, never a user id from the address.
  it('passes the logged-in id to every route', async () => {
    const query = { unread: 'true' };

    await expect(controller.listMine(USER, query)).resolves.toBe('list');
    await expect(controller.countUnread(USER)).resolves.toBe('count');
    await expect(controller.markRead(USER, 31)).resolves.toBe('read');
    await expect(controller.markAllRead(USER)).resolves.toBe('all read');

    expect(listMine).toHaveBeenCalledWith(7, query);
    expect(countUnread).toHaveBeenCalledWith(7);
    expect(markRead).toHaveBeenCalledWith(31, 7);
    expect(markAllRead).toHaveBeenCalledWith(7);
  });
});
