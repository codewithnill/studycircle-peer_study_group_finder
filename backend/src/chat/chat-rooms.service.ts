// imports: "Injectable" marks a class so nestjs can create it and hand it to other classes.
// "Logger" writes messages to the server log (the terminal). the client never sees them.
import { Injectable, Logger } from '@nestjs/common';
// import type: the socket.io namespace (the "/chat" channel). only the type is needed here.
import type { Namespace } from 'socket.io';
// import: the event names and the room name helpers.
import { CHAT_EVENTS, groupRoom, userRoom } from './chat.constants';

// @Injectable() tells nestjs that this class can be created by nestjs and given to other classes (dependency injection).
@Injectable()
// the chat rooms service. it is the one door for changing who receives a group's live messages, from outside the gateway.
// the groups module calls it after a member is removed or leaves, so an open connection loses access at once.
// the messages service calls it after a delete, so open screens take the deleted message away.
// it lives in the chat module and is exported, so the groups module imports the chat module and not the other way round.
// that keeps the two modules free of a circular import.
export class ChatRoomsService {
  // a logger named after this class, so log lines show where they came from.
  private readonly logger = new Logger(ChatRoomsService.name);
  // the "/chat" namespace. the gateway hands it over when it starts. it stays null in unit tests that build no gateway.
  private namespace: Namespace | null = null;
  // the function to call after a message was deleted. the inbox service sets it.
  private deletedListener: ((groupId: number) => void) | null = null;

  // remembers who else wants to hear about a deleted message.
  // this way the callers of "announceMessageDeleted" do not need to know about the inbox.
  onMessageDeleted(listener: (groupId: number) => void): void {
    this.deletedListener = listener;
  }

  // sends one event to every open connection of the given people, in any group or none.
  // safety: the caller must pass only people who may see the content right now.
  emitToUsers(userIds: number[], event: string, payload: object): void {
    // an empty list would mean "send to everyone", so it must stop here.
    if (!this.namespace || userIds.length === 0) {
      return;
    }
    try {
      this.namespace.to(userIds.map(userRoom)).emit(event, payload);
    } catch (error) {
      // the change is already saved, so a failed live event is only logged.
      this.logger.error('could not send the live event', error instanceof Error ? error.stack : String(error));
    }
  }

  // the gateway calls this once, right after the socket.io server starts.
  attach(namespace: Namespace): void {
    this.namespace = namespace;
  }

  // the leader removed a person: every open connection of that person leaves the group room at once,
  // and gets the "removed_from_group" event, so the frontend can close the chat and show a short note.
  // safety: from this moment the person receives no more messages of the group, even with a tab still open.
  // the per-message database check stays as a second safety net for sending.
  removeUserFromGroup(userId: number, groupId: number): void {
    this.endGroupAccess(userId, groupId, true);
  }

  // a person left a group by themselves: every open connection of that person leaves the group room.
  // no event is sent, because the person pressed "leave" themselves and the frontend already knows.
  removeLeaverFromGroup(userId: number, groupId: number): void {
    this.endGroupAccess(userId, groupId, false);
  }

  // an admin suspended or deleted a person: every open connection of that person is closed.
  // safety: without this, an open tab would keep receiving messages until the login token runs out.
  disconnectUser(userId: number): void {
    if (!this.namespace) {
      return;
    }
    try {
      // "disconnectSockets(true)" also closes the connection under the chat channel.
      this.namespace.in(userRoom(userId)).disconnectSockets(true);
    } catch (error) {
      // only logged. every later chat event of this person is refused anyway.
      this.logger.error('could not disconnect the person', error instanceof Error ? error.stack : String(error));
    }
  }

  // an admin removed a group: every connection leaves the group room and gets "removed_from_group".
  closeGroupRoom(groupId: number): void {
    if (!this.namespace) {
      return;
    }
    try {
      // tell the connections first, while they are still in the room.
      this.namespace.to(groupRoom(groupId)).emit(CHAT_EVENTS.removedFromGroup, { group_id: groupId });
      this.namespace.in(groupRoom(groupId)).socketsLeave(groupRoom(groupId));
    } catch (error) {
      this.logger.error('could not close the group room', error instanceof Error ? error.stack : String(error));
    }
  }

  // a message was deleted: every connection in the group room gets "message_deleted" with the message id,
  // so open screens take the message away at once. the id is sent as text, because json cannot carry a bigint.
  // the delete is already saved when this runs, so a problem here is only logged.
  announceMessageDeleted(groupId: number, messageId: bigint): void {
    // the inbox hears it too, so a deleted text leaves the preview.
    this.deletedListener?.(groupId);
    if (!this.namespace) {
      return;
    }
    try {
      this.namespace.to(groupRoom(groupId)).emit(CHAT_EVENTS.messageDeleted, {
        id: messageId.toString(),
        group_id: groupId,
      });
    } catch (error) {
      this.logger.error('could not announce the deleted message', error instanceof Error ? error.stack : String(error));
    }
  }

  // pulls every connection of one person out of one group room, and tells them when asked to.
  // the member change has already been saved when this runs, so a problem here must never undo it or break the reply.
  private endGroupAccess(userId: number, groupId: number, notify: boolean): void {
    // no gateway (for example in a unit test of another service) means there are no live connections to change.
    if (!this.namespace) {
      return;
    }
    try {
      // tell the person first, while their connections can still be found by their private room.
      if (notify) {
        this.namespace.to(userRoom(userId)).emit(CHAT_EVENTS.removedFromGroup, { group_id: groupId });
      }
      // "in(user room).socketsLeave(group room)" makes every connection in the person's private room leave the group room.
      this.namespace.in(userRoom(userId)).socketsLeave(groupRoom(groupId));
    } catch (error) {
      // only logged. the member row is already "removed" or "left", so every later chat event is refused anyway.
      this.logger.error('could not update the chat rooms', error instanceof Error ? error.stack : String(error));
    }
  }
}
