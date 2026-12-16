// import: the type of the logged-in person, so the fake person below has the right shape.
import { AuthUser } from '../auth/decorators/current-user.decorator';
// import: the controller under test.
import { SessionsController } from './sessions.controller';
// import: the service type. a small fake stands in for it, so these tests check only that the controller passes things on.
import { SessionsService } from './sessions.service';

// the logged-in person in every test. only the id matters to the controller.
const USER = { userId: 7 } as AuthUser;

// "describe" groups the tests for one thing. here: the sessions controller.
// the controller holds no rules, so each test only checks that it calls the right service method
// with the person's id from the login and gives back what the service gives back.
describe('SessionsController', () => {
  // every fake service method, each kept in its own variable (lint rule "unbound-method").
  let createSession: jest.Mock;
  let listGroupSessions: jest.Mock;
  let listMyUpcomingSessions: jest.Mock;
  let getSession: jest.Mock;
  let updateSession: jest.Mock;
  let cancelSession: jest.Mock;
  let completeSession: jest.Mock;
  let attend: jest.Mock;
  let unattend: jest.Mock;
  let markAttendance: jest.Mock;
  // the controller under test.
  let controller: SessionsController;

  // "beforeEach" runs before every test, so each test starts with clean fakes.
  // each fake gives back a different word, so a test can tell which method answered.
  beforeEach(() => {
    createSession = jest.fn().mockResolvedValue('created');
    listGroupSessions = jest.fn().mockResolvedValue('group list');
    listMyUpcomingSessions = jest.fn().mockResolvedValue('my list');
    getSession = jest.fn().mockResolvedValue('one session');
    updateSession = jest.fn().mockResolvedValue('updated');
    cancelSession = jest.fn().mockResolvedValue('cancelled');
    completeSession = jest.fn().mockResolvedValue('completed');
    attend = jest.fn().mockResolvedValue('attending');
    unattend = jest.fn().mockResolvedValue('not attending');
    markAttendance = jest.fn().mockResolvedValue('marked');

    controller = new SessionsController({
      createSession,
      listGroupSessions,
      listMyUpcomingSessions,
      getSession,
      updateSession,
      cancelSession,
      completeSession,
      attend,
      unattend,
      markAttendance,
    } as unknown as SessionsService);
  });

  // the two group routes pass the group id from the address and the person's id from the login.
  it('passes the group id and the user id to create and list', async () => {
    const body = { title: 'Linked list practice' };
    const query = { when: 'past' };

    await expect(controller.createSession(USER, 12, body as never)).resolves.toBe('created');
    await expect(controller.listGroupSessions(USER, 12, query as never)).resolves.toBe('group list');

    expect(createSession).toHaveBeenCalledWith(12, 7, body);
    expect(listGroupSessions).toHaveBeenCalledWith(12, 7, query);
  });

  // safety: the dashboard list uses only the id from the login, never an id from the address.
  it('passes only the logged-in id to the dashboard list', async () => {
    const query = { page: '2' };

    await expect(controller.listMyUpcomingSessions(USER, query)).resolves.toBe('my list');

    expect(listMyUpcomingSessions).toHaveBeenCalledWith(7, query);
  });

  // the routes on one session pass the session id from the address and the person's id from the login.
  it('passes the session id and the user id to every session route', async () => {
    const editBody = { title: 'New title' };
    const cancelBody = { cancelReason: 'The exam moved' };
    const marks = { records: [{ userId: 5, attended: true }] };

    await expect(controller.getSession(USER, 40)).resolves.toBe('one session');
    await expect(controller.updateSession(USER, 40, editBody as never)).resolves.toBe('updated');
    await expect(controller.cancelSession(USER, 40, cancelBody)).resolves.toBe('cancelled');
    await expect(controller.completeSession(USER, 40)).resolves.toBe('completed');
    await expect(controller.attend(USER, 40)).resolves.toBe('attending');
    await expect(controller.unattend(USER, 40)).resolves.toBe('not attending');
    await expect(controller.markAttendance(USER, 40, marks)).resolves.toBe('marked');

    expect(getSession).toHaveBeenCalledWith(40, 7);
    expect(updateSession).toHaveBeenCalledWith(40, 7, editBody);
    expect(cancelSession).toHaveBeenCalledWith(40, 7, cancelBody);
    expect(completeSession).toHaveBeenCalledWith(40, 7);
    expect(attend).toHaveBeenCalledWith(40, 7);
    expect(unattend).toHaveBeenCalledWith(40, 7);
    expect(markAttendance).toHaveBeenCalledWith(40, 7, marks);
  });
});
