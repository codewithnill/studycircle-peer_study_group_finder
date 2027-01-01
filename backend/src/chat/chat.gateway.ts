// imports: "Logger" writes messages to the server log. "NotFoundException" is the 404 error, and "UnauthorizedException" is the 401 error.
import { Logger, NotFoundException, UnauthorizedException } from '@nestjs/common';
// imports from the nestjs websockets package.
// "WebSocketGateway" turns a class into a gateway: a class that owns a socket.io server.
// "WebSocketServer" asks nestjs to put that server into a field of the class.
// the three "OnGateway..." interfaces are the shapes of the start, connect, and disconnect hooks.
import {
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
// import type: the socket.io types. a "Namespace" is the "/chat" channel, and a "Socket" is one open connection.
// "DefaultEventsMap" is the standard "any event name" list, used where events are not listed one by one.
import type { DefaultEventsMap, Namespace, Socket } from 'socket.io';
// import: the login failure sentence of the http guard, so chat and http say exactly the same thing.
import { UNAUTHENTICATED_MESSAGE } from '../auth/guards/jwt-auth.guard';
// import: the group "not found" sentence, shared with the http group routes.
import { GROUP_NOT_FOUND_MESSAGE } from '../groups/groups.constants';
// import: the login check for connections and events.
import { ChatAuthService, ChatSession } from './chat-auth.service';
// import: the error tools for event replies.
import { ChatErrorReply, toChatErrorReply } from './chat-errors';
// import: the reader that checks the data of each event.
import { parseChatPayload } from './chat-payload';
// import: the rate limits of the chat events.
import { ChatRateLimiter } from './chat-rate-limiter';
// import: the rooms service, which other modules use to cut off a removed member.
import { ChatRoomsService } from './chat-rooms.service';
// imports the inbox service, which tells the header of every member about a new message.
import { InboxService } from './inbox.service';
// imports: the namespace, the event names, the room helpers, and the server error sentence.
import {
  CHAT_EVENTS,
  CHAT_NAMESPACE,
  CHAT_RATE_LIMIT_MESSAGE,
  CHAT_SERVER_ERROR_MESSAGE,
  groupRoom,
  userRoom,
} from './chat.constants';
// imports: the shapes of the event data.
import { ChatGroupDto } from './dto/chat-group.dto';
import { SendMessageDto } from './dto/send-message.dto';
// imports: the database rules of the chat and the socket shape of a message.
import { MessagePayload, MessagesService, toMessagePayload } from './messages.service';

// the function that a client may pass as the last argument of an event, to get a reply (an "ack").
// socket.io calls it on the client side with whatever the server passes in.
type Ack = (reply: unknown) => void;

// what the socket keeps about the logged-in person. socket.io gives every socket a free "data" object for this.
interface ChatSocketData {
  session?: ChatSession;
}

// the socket type used in this file: a socket whose "data" holds the session.
// the first three type slots keep the standard event lists, and the fourth one sets the type of "data".
type ChatSocket = Socket<DefaultEventsMap, DefaultEventsMap, DefaultEventsMap, ChatSocketData>;

// the reply that "join_group" and "leave_group" give: the group id.
interface GroupReply {
  group_id: number;
}

// builds the error that refuses a connection. socket.io sends its message and its "data" to the client
// as the "connect_error" event, so the frontend can read the same three keys as an http error.
function connectionRefused(statusCode: number, message: string): Error & { data: ChatErrorReply } {
  const error = new Error(message) as Error & { data: ChatErrorReply };
  error.data = { status_code: statusCode, message, errors: [] };
  return error;
}

// @WebSocketGateway() tells nestjs that this class owns a socket.io server.
// "namespace" puts it on the "/chat" channel. no port is given, so it shares port 3000 with the http routes.
// the origin rule, the cookie rule, and the packet size cap come from ChatIoAdapter (set up in configureApp()).
@WebSocketGateway({ namespace: CHAT_NAMESPACE })
// the chat gateway: the live part of the group chat.
// it checks the login on connect and on every event, keeps each connection in the right group rooms,
// saves messages through the messages service, and sends each new message to everyone in the group room.
//
// why the events are handled with socket.on() and not with nestjs @SubscribeMessage():
// the app-wide guards, pipes, interceptor, and error filter are written for http requests.
// on a @SubscribeMessage() handler they would run too, and they would fail (for example, the login guard
// would look for an express cookie object that a socket does not have). handling the events by hand keeps
// those http pieces away from chat, and every chat rule stays visible in this one file.
export class ChatGateway
  implements OnGatewayInit<Namespace>, OnGatewayConnection<ChatSocket>, OnGatewayDisconnect<ChatSocket>
{
  // @WebSocketServer() asks nestjs to put the "/chat" namespace here when the gateway starts.
  @WebSocketServer()
  private readonly namespace: Namespace;

  // a logger named after this class, so log lines show where they came from.
  private readonly logger = new Logger(ChatGateway.name);

  // one timer per open connection. each timer closes its connection when the login token runs out.
  // the key is the socket id, so the timer can be stopped when the connection closes earlier.
  private readonly expiryTimers = new Map<string, NodeJS.Timeout>();

  // the constructor receives the four chat services from nestjs.
  constructor(
    private readonly chatAuth: ChatAuthService,
    private readonly messages: MessagesService,
    private readonly rooms: ChatRoomsService,
    private readonly rateLimiter: ChatRateLimiter,
    // tells every member of the group, also those who do not have the chat open.
    private readonly inbox: InboxService,
  ) {}

  // runs once, right after the socket.io server starts.
  afterInit(namespace: Namespace): void {
    // hand the namespace to the rooms service, so other modules can cut off a removed member.
    this.rooms.attach(namespace);

    // "use" adds a middleware: a function that runs for every new connection before it is accepted.
    // calling next() accepts the connection. calling next(error) refuses it, and the client gets "connect_error".
    // safety: this is the login check on connect. the http login guard does not cover websockets.
    namespace.use((socket, next) => {
      void this.authenticateHandshake(socket as ChatSocket).then(
        (error) => next(error ?? undefined),
        // an unexpected problem (for example the database is down) refuses the connection with the generic sentence.
        (error: unknown) => {
          this.logger.error('chat handshake failed', error instanceof Error ? error.stack : String(error));
          next(connectionRefused(500, CHAT_SERVER_ERROR_MESSAGE));
        },
      );
    });
  }

  // runs for every connection that passed the login check.
  // it is not "async" on purpose: the event handlers must be in place before the first event of the client is read.
  handleConnection(socket: ChatSocket): void {
    const session = socket.data.session;
    // the middleware always sets the session, so this is only a safety net.
    if (!session) {
      socket.disconnect(true);
      return;
    }

    // every connection joins the person's private room, so the rooms service can find all of their open tabs.
    void socket.join(userRoom(session.userId));

    // close the connection when the 15-minute login token runs out.
    this.startExpiryTimer(socket, session);

    // the three client events. each one runs through runEvent(), which checks the login again,
    // catches every error, and sends the reply to the client's ack function.
    // the last argument of runEvent() is the rate limit of that event.
    // joining and leaving share one limit.
    const roomLimit = () => this.rateLimiter.tryConsumeRoomEvent(session.userId);
    socket.on(CHAT_EVENTS.joinGroup, (payload: unknown, ack?: unknown) => {
      void this.runEvent(socket, payload, ack, (data) => this.joinGroup(socket, session, data), roomLimit);
    });
    socket.on(CHAT_EVENTS.leaveGroup, (payload: unknown, ack?: unknown) => {
      void this.runEvent(socket, payload, ack, (data) => this.leaveGroup(socket, data), roomLimit);
    });
    // "send_message" has its own, lower limit.
    const messageLimit = () => this.rateLimiter.tryConsume(session.userId);
    socket.on(CHAT_EVENTS.sendMessage, (payload: unknown, ack?: unknown) => {
      void this.runEvent(socket, payload, ack, (data) => this.sendMessage(session, data), messageLimit);
    });
  }

  // runs when a connection closes, for any reason. it stops the expiry timer, so no timer is left behind.
  // socket.io removes the socket from every room by itself.
  handleDisconnect(socket: ChatSocket): void {
    this.stopExpiryTimer(socket.id);
  }

  // checks the login cookie of a new connection. gives null when the connection may continue,
  // or the error that refuses it.
  private async authenticateHandshake(socket: ChatSocket): Promise<Error | null> {
    // the browser puts the HttpOnly login cookie into the "Cookie" header of the handshake by itself.
    const session = await this.chatAuth.authenticate(socket.handshake.headers.cookie);
    if (!session) {
      // the same sentence as the http login guard, for every kind of login failure.
      return connectionRefused(401, UNAUTHENTICATED_MESSAGE);
    }
    // keep the session on the socket for the rest of the connection.
    socket.data.session = session;
    return null;
  }

  // runs one client event safely and sends the reply to the ack function, when the client gave one.
  // a success reply is { "data": ... }, and an error reply has the three keys of an http error.
  // "isUnderLimit" counts this attempt for its rate limit, and gives false when the limit is reached.
  private async runEvent<T>(
    socket: ChatSocket,
    payload: unknown,
    ack: unknown,
    work: (data: unknown) => Promise<T>,
    isUnderLimit: () => boolean,
  ): Promise<void> {
    // a client may send only an ack function and no data, like socket.emit('leave_group', callback).
    // then the function arrives as the first argument, so the two are swapped back.
    let data = payload;
    let reply: Ack | undefined = typeof ack === 'function' ? (ack as Ack) : undefined;
    if (typeof payload === 'function' && reply === undefined) {
      reply = payload as Ack;
      data = undefined;
    }

    // safety: the rate limit is checked first, before any database work, so a flood of messages
    // costs the server almost nothing. every attempt counts, even one that would be refused later.
    if (!isUnderLimit()) {
      reply?.({ status_code: 429, message: CHAT_RATE_LIMIT_MESSAGE, errors: [] });
      return;
    }

    try {
      // safety: the login is checked again on every event, not only on connect.
      await this.assertSessionStillValid(socket);
      const result = await work(data);
      reply?.({ data: result });
    } catch (error) {
      const errorReply = toChatErrorReply(error, this.logger);
      reply?.(errorReply);
      // a 401 means the login has ended, so the connection is closed after the reply is sent.
      if (errorReply.status_code === 401) {
        socket.disconnect(true);
      }
    }
  }

  // refuses the event with 401 when the token has run out, or the account is now suspended or deleted.
  private async assertSessionStillValid(socket: ChatSocket): Promise<void> {
    const session = socket.data.session;
    // the timer closes the connection at the expiry time, and this check covers the last moment before it fires.
    if (!session || session.expiresAt.getTime() <= Date.now()) {
      throw new UnauthorizedException(UNAUTHENTICATED_MESSAGE);
    }
    // safety: the account state is read from the database on every event, the same as the http login guard,
    // so a suspension works on an open connection too.
    if (!(await this.chatAuth.isAccountActive(session.userId))) {
      throw new UnauthorizedException(UNAUTHENTICATED_MESSAGE);
    }
  }

  // "join_group": an active member starts receiving the live messages of one group.
  private async joinGroup(socket: ChatSocket, session: ChatSession, data: unknown): Promise<GroupReply> {
    const { groupId } = await parseChatPayload(ChatGroupDto, data);

    // a non-member, a removed member, and a removed or deleted group all get the group's 404.
    if (!(await this.messages.findReadableGroup(groupId, session.userId))) {
      throw new NotFoundException(GROUP_NOT_FOUND_MESSAGE);
    }

    // join the group room. from now on this connection receives the group's "new_message" events.
    await socket.join(groupRoom(groupId));

    // safety: check once more after joining. if the leader removed this person at the same moment,
    // the removal may have emptied the room just before this connection joined it. the second check catches that.
    if (!(await this.messages.findReadableGroup(groupId, session.userId))) {
      await socket.leave(groupRoom(groupId));
      throw new NotFoundException(GROUP_NOT_FOUND_MESSAGE);
    }

    return { group_id: groupId };
  }

  // "leave_group": the connection stops receiving the live messages of one group.
  // no membership check is needed, because leaving a room only takes access away.
  private async leaveGroup(socket: ChatSocket, data: unknown): Promise<GroupReply> {
    const { groupId } = await parseChatPayload(ChatGroupDto, data);
    await socket.leave(groupRoom(groupId));
    return { group_id: groupId };
  }

  // "send_message": an active member sends one message. it is saved first, then sent to everyone in the group room.
  private async sendMessage(session: ChatSession, data: unknown): Promise<MessagePayload> {
    const dto = await parseChatPayload(SendMessageDto, data);

    // the service checks the membership and the archived state, then saves the message.
    // safety: the sender is the logged-in person from the session, never a field of the event data.
    const view = await this.messages.createMessage(dto.groupId, session.userId, dto.body);
    const message = toMessagePayload(view);

    // send the saved message to every connection in the group room, the sender's connection too.
    // the frontend skips a message whose id it already shows, so the sender never sees it twice.
    // safety: the payload has only the id, group id, body, author id and name, and the time. no email, no token.
    this.namespace.to(groupRoom(dto.groupId)).emit(CHAT_EVENTS.newMessage, message);

    // "void" means: do not wait. the sender's reply is not slowed down by the inbox.
    void this.inbox.announceNewMessage(message);

    return message;
  }

  // starts the timer that closes the connection when the login token runs out.
  private startExpiryTimer(socket: ChatSocket, session: ChatSession): void {
    // how long the token still lives, in milliseconds. a token that is already over closes the connection at once.
    const delay = Math.max(0, session.expiresAt.getTime() - Date.now());

    const timer = setTimeout(() => {
      this.expiryTimers.delete(socket.id);
      // tell the client why, with the three keys of an http error, so the frontend can refresh the login and reconnect.
      socket.emit(CHAT_EVENTS.sessionExpired, { status_code: 401, message: UNAUTHENTICATED_MESSAGE, errors: [] });
      socket.disconnect(true);
    }, delay);

    // "unref" means this timer alone does not keep the node process running (for example when the tests finish).
    timer.unref();
    this.expiryTimers.set(socket.id, timer);
  }

  // stops the expiry timer of one connection, if it still runs.
  private stopExpiryTimer(socketId: string): void {
    const timer = this.expiryTimers.get(socketId);
    if (timer) {
      clearTimeout(timer);
      this.expiryTimers.delete(socketId);
    }
  }
}
