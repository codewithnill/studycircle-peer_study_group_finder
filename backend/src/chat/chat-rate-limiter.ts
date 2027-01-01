// import: "Injectable" marks a class so nestjs can create it and hand it to other classes.
import { Injectable } from '@nestjs/common';
// imports: the limits and time windows of the two chat rate limits.
import {
  CHAT_MESSAGE_LIMIT,
  CHAT_MESSAGE_WINDOW_MS,
  CHAT_ROOM_EVENT_LIMIT,
  CHAT_ROOM_EVENT_WINDOW_MS,
} from './chat.constants';

// @Injectable() tells nestjs that this class can be created by nestjs and given to other classes (dependency injection).
@Injectable()
// the rate limits of the chat: 10 messages, and 30 room events, per person in any 10 seconds.
// the http rate limiter (@nestjs/throttler) works only on http requests, so socket events need their own counter.
// it keeps, for each person, the times of their recent send attempts (a "sliding window": the last 10 seconds,
// counted back from right now, so a burst can never squeeze 20 messages around a fixed clock edge).
// the counts live in memory, like the http limits. they reset when the server restarts,
// and they are not shared between servers (the same known limit as the http rate limits).
// memory use stays small: at most two short lists for each person who has used the chat since the start.
export class ChatRateLimiter {
  // the recent send attempts of each person, oldest first, in milliseconds. the key is the user id.
  private readonly messageAttempts = new Map<number, number[]>();

  // the recent join and leave attempts of each person. it is separate, so opening chats never uses up messages.
  private readonly roomAttempts = new Map<number, number[]>();

  // counts one send attempt and says whether it may go on.
  // "now" can be given by a unit test, so the test can move time forward without waiting.
  tryConsume(userId: number, now: number = Date.now()): boolean {
    return this.consume(this.messageAttempts, userId, CHAT_MESSAGE_LIMIT, CHAT_MESSAGE_WINDOW_MS, now);
  }

  // counts one "join_group" or "leave_group" attempt and says whether it may go on.
  tryConsumeRoomEvent(userId: number, now: number = Date.now()): boolean {
    return this.consume(this.roomAttempts, userId, CHAT_ROOM_EVENT_LIMIT, CHAT_ROOM_EVENT_WINDOW_MS, now);
  }

  // the shared counting rule of both limits.
  // gives true while the person is under the limit, and false once they have reached it.
  private consume(
    attempts: Map<number, number[]>,
    userId: number,
    limit: number,
    windowMs: number,
    now: number,
  ): boolean {
    // the start of the window: anything older than this no longer counts.
    const windowStart = now - windowMs;

    // keep only the attempts inside the window.
    const recent = (attempts.get(userId) ?? []).filter((time) => time > windowStart);

    // the limit is reached: refuse. the refused attempt is not stored, so a person who keeps
    // clicking cannot push their own wait longer than one window.
    if (recent.length >= limit) {
      attempts.set(userId, recent);
      return false;
    }

    // under the limit: store this attempt and let it go on.
    recent.push(now);
    attempts.set(userId, recent);
    return true;
  }
}
