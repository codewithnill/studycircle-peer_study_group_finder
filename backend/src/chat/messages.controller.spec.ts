// import: the fixed role words, for the fake logged-in person.
import { Role } from '../generated/prisma/client';
// import: the type of the logged-in person.
import { AuthUser } from '../auth/decorators/current-user.decorator';
// import: the service type. a small fake stands in for it.
import { MessagesService } from './messages.service';
// import: the controller under test.
import { MessagesController } from './messages.controller';

// "describe" groups the tests for one thing. here: the messages controller.
describe('MessagesController', () => {
  // the fake service functions, each kept in its own variable (lint rule "unbound-method").
  let listHistory: jest.Mock;
  let deleteMessage: jest.Mock;
  // the controller under test.
  let controller: MessagesController;
  // the logged-in person.
  const user: AuthUser = { userId: 3, role: Role.student };

  beforeEach(() => {
    listHistory = jest.fn().mockResolvedValue('history page');
    deleteMessage = jest.fn().mockResolvedValue({ id: 9007n, deleted: true });
    controller = new MessagesController({ listHistory, deleteMessage } as unknown as MessagesService);
  });

  // the history route hands the group, the logged-in person, and the whole query to the service.
  it('passes the history request to the service', async () => {
    const dto = { beforeId: '9007', limit: '20' };

    await expect(controller.listMessages(user, 26, dto)).resolves.toBe('history page');
    expect(listHistory).toHaveBeenCalledWith(26, 3, dto);
  });

  // safety: the delete route uses the person from the login, never an id from the request.
  it('passes the delete request to the service', async () => {
    await expect(controller.deleteMessage(user, 9007n)).resolves.toEqual({ id: 9007n, deleted: true });
    expect(deleteMessage).toHaveBeenCalledWith(9007n, 3);
  });
});
