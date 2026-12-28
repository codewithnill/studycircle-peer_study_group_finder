// import: the nestjs logger. one test silences it, so the expected error line does not clutter the test output.
import { Logger } from '@nestjs/common';
// import type: the socket.io namespace type. a small fake stands in for it.
import type { Namespace } from 'socket.io';
// import: the service under test.
import { ChatRoomsService } from './chat-rooms.service';

// "describe" groups the tests for one thing. here: the chat rooms service.
describe('ChatRoomsService', () => {
  // every fake function, each kept in its own variable (lint rule "unbound-method").
  let to: jest.Mock;
  let emit: jest.Mock;
  let inRoom: jest.Mock;
  let socketsLeave: jest.Mock;
  // the fake "/chat" namespace.
  let namespace: Namespace;
  // the service under test.
  let service: ChatRoomsService;

  // "beforeEach" runs before every test, so each test starts with a fresh fake namespace.
  beforeEach(() => {
    emit = jest.fn();
    socketsLeave = jest.fn();
    to = jest.fn().mockReturnValue({ emit });
    inRoom = jest.fn().mockReturnValue({ socketsLeave });
    namespace = { to, in: inRoom } as unknown as Namespace;
    service = new ChatRoomsService();
  });

  // with no gateway yet, nothing happens and nothing breaks.
  it('does nothing before the gateway attaches the namespace', () => {
    expect(() => service.removeUserFromGroup(34, 26)).not.toThrow();
    expect(to).not.toHaveBeenCalled();
  });

  // safety: a removed person is told, and every open connection of theirs leaves the group room.
  it('tells the removed person and pulls all their connections out of the group room', () => {
    service.attach(namespace);

    service.removeUserFromGroup(34, 26);

    expect(to).toHaveBeenCalledWith('user:34');
    expect(emit).toHaveBeenCalledWith('removed_from_group', { group_id: 26 });
    expect(inRoom).toHaveBeenCalledWith('user:34');
    expect(socketsLeave).toHaveBeenCalledWith('group:26');
  });

  // a person who left by themselves leaves the room, with no event.
  it('pulls a leaver out of the group room without an event', () => {
    service.attach(namespace);

    service.removeLeaverFromGroup(34, 26);

    expect(emit).not.toHaveBeenCalled();
    expect(socketsLeave).toHaveBeenCalledWith('group:26');
  });

  // a deleted message is announced to the whole group room, with the id as text.
  it('announces a deleted message to the group room', () => {
    service.attach(namespace);

    service.announceMessageDeleted(26, 9007n);

    expect(to).toHaveBeenCalledWith('group:26');
    expect(emit).toHaveBeenCalledWith('message_deleted', { id: '9007', group_id: 26 });
  });

  // with no gateway yet, the announcement does nothing and nothing breaks.
  it('does nothing for a deleted message before the gateway attaches', () => {
    expect(() => service.announceMessageDeleted(26, 9007n)).not.toThrow();
    expect(emit).not.toHaveBeenCalled();
  });

  // a socket.io problem is only logged. the member change is already saved and must not fail because of chat.
  it('never throws when socket.io fails', () => {
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    socketsLeave.mockImplementation(() => {
      throw new Error('adapter problem');
    });
    service.attach(namespace);

    expect(() => service.removeUserFromGroup(34, 26)).not.toThrow();
  });

  // safety: a suspended person loses every open connection at once.
  it('disconnects every connection of one person, and does nothing before the gateway attaches', () => {
    const disconnectSockets = jest.fn();
    inRoom.mockReturnValue({ disconnectSockets });
    // before "attach" there is no namespace, so nothing happens.
    service.disconnectUser(34);
    expect(inRoom).not.toHaveBeenCalled();
    service.attach(namespace);

    service.disconnectUser(34);

    expect(inRoom).toHaveBeenCalledWith('user:34');
    expect(disconnectSockets).toHaveBeenCalledWith(true);
  });

  // an admin removed a group: everyone is told and leaves the room.
  it('closes the room of a removed group', () => {
    service.attach(namespace);

    service.closeGroupRoom(26);

    expect(to).toHaveBeenCalledWith('group:26');
    expect(emit).toHaveBeenCalledWith('removed_from_group', { group_id: 26 });
    expect(socketsLeave).toHaveBeenCalledWith('group:26');
  });
});
