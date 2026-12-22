// import: "Injectable" marks a class so nestjs can create it and hand it to other classes.
import { Injectable } from '@nestjs/common';
// imports: the limit and the time window of the message rate limit.
import { CHAT_MESSAGE_LIMIT, CHAT_MESSAGE_WINDOW_MS } from './chat.constants';

// @Injectable() tells nestjs that this class can be created by nestjs and given to other classes (dependency injection).
@Injectable()
// the message rate limit of the chat: at most 10 messages per person in any 10 seconds.
// the http rate limiter (@nestjs/throttler) works only on http requests, so socket events need their own counter.
// it keeps, for each person, the times of their recent send attempts (a "sliding window": the last 10 seconds,
// counted back from right now, so a burst can never squeeze 20 messages around a fixed clock edge).
// the counts live in memory, like the http limits. they reset when the server restarts,
// and they are not shared between servers (the same known limit as the http rate limits).
// memory use stays small: one short list (at most 10 times) for each person who has sent a message since the start.
export class ChatRateLimiter {
  // the recent attempt times of each person, oldest first, in milliseconds. the key is the user id.
  private readonly attempts = new Map<number, number[]>();

  // counts one send attempt and says whether it may go on.
  // gives true while the person is under the limit, and false once they have reached it.
  // "now" can be given by a unit test, so the test can move time forward without waiting.
  tryConsume(userId: number, now: number = Date.now()): boolean {
    // the start of the window: anything older than this no longer counts.
    const windowStart = now - CHAT_MESSAGE_WINDOW_MS;

    // keep only the attempts inside the window.
    const recent = (this.attempts.get(userId) ?? []).filter((time) => time > windowStart);

    // the limit is reached: refuse. the refused attempt is not stored, so a person who keeps
    // clicking cannot push their own wait longer than one window.
    if (recent.length >= CHAT_MESSAGE_LIMIT) {
      this.attempts.set(userId, recent);
      return false;
    }

    // under the limit: store this attempt and let it go on.
    recent.push(now);
    this.attempts.set(userId, recent);
    return true;
  }
}
