// the shared names, limits, and messages for the live group chat, in one place.
// the gateway, the services, and the tests all import them from here, so a name can never be typed two ways.

// the socket.io "namespace" of the chat. a namespace is like a separate channel on the same port.
// the full address is http://localhost:3000/chat, so chat traffic never mixes with any other socket feature added later.
export const CHAT_NAMESPACE = '/chat';

// the event names. client events are sent by the browser, server events are sent by the backend.
// each name uses snake_case, like the json keys in the api shape rules.
export const CHAT_EVENTS = {
  // client -> server: start receiving the live messages of one group.
  joinGroup: 'join_group',
  // client -> server: stop receiving the live messages of one group.
  leaveGroup: 'leave_group',
  // client -> server: send one message to a group.
  sendMessage: 'send_message',
  // server -> everyone in a group room: one new saved message.
  newMessage: 'new_message',
  // server -> one person: the leader removed this person, so the group's live messages stop.
  removedFromGroup: 'removed_from_group',
  // server -> one connection: the 15-minute login token ran out, so the connection is closed.
  sessionExpired: 'session_expired',
} as const;

// the longest message body, counted after the spaces at both ends are removed.
// it matches the schema's example for messages.body and the post body limit.
export const MESSAGE_BODY_MAX_LENGTH = 2000;

// the biggest single packet the server accepts, in bytes (64 kb).
// a 2,000-character message is at most about 8 kb (a bangla letter takes 3 bytes, an emoji 4), so 64 kb leaves plenty of room.
// safety: the socket.io default is 1 mb. a smaller cap stops one connection from pushing huge packets into server memory.
export const CHAT_MAX_PACKET_BYTES = 64 * 1024;

// builds the room name of a group, like "group:26".
// a room is a socket.io list of connections. sending to a room reaches every connection in that list.
export function groupRoom(groupId: number): string {
  return `group:${groupId}`;
}

// builds the private room of one person, like "user:34".
// every connection of that person joins it, so the server can reach all of their open tabs at once
// (for example, to pull them out of a group room when the leader removes them).
export function userRoom(userId: number): string {
  return `user:${userId}`;
}

// 409: a message was sent to an archived group. an archived group is kept only for history.
export const CHAT_GROUP_ARCHIVED_MESSAGE = 'Messages cannot be sent in an archived group';

// 400: the event data was not an object at all (for example a plain number or a list).
// it is the same sentence as broken json on an http route (api shape rules, section 3, rule 6).
export const CHAT_BAD_PAYLOAD_MESSAGE = 'The request could not be understood';

// 400: one or more fields failed their checks. the same sentence as the http validation errors.
export const CHAT_VALIDATION_MESSAGE = 'Validation failed';

// 500: any unexpected problem. the same sentence as every 5xx reply on the http routes.
// safety: it never says what really went wrong. the details go only to the server log.
export const CHAT_SERVER_ERROR_MESSAGE = 'Something went wrong on our side';
