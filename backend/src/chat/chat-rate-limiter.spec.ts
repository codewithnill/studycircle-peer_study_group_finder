// import: the limits and the windows, so the tests follow the real numbers.
import {
  CHAT_MESSAGE_LIMIT,
  CHAT_MESSAGE_WINDOW_MS,
  CHAT_ROOM_EVENT_LIMIT,
  CHAT_ROOM_EVENT_WINDOW_MS,
} from './chat.constants';
// import: the class under test.
import { ChatRateLimiter } from './chat-rate-limiter';

// "describe" groups the tests for one thing. here: the message rate limit.
describe('ChatRateLimiter', () => {
  // the limiter under test, fresh for each test.
  let limiter: ChatRateLimiter;
  // a fixed start time, so the tests can move the clock by hand.
  const START = 1_000_000;

  beforeEach(() => {
    limiter = new ChatRateLimiter();
  });

  // the first 10 attempts pass, and the 11th in the same window is refused.
  it('allows 10 messages in 10 seconds and refuses the 11th', () => {
    for (let i = 0; i < CHAT_MESSAGE_LIMIT; i += 1) {
      expect(limiter.tryConsume(1, START + i)).toBe(true);
    }
    expect(limiter.tryConsume(1, START + 100)).toBe(false);
  });

  // the window slides: once the oldest attempt is older than 10 seconds, one more message may go.
  it('frees a place once the oldest attempt leaves the window', () => {
    for (let i = 0; i < CHAT_MESSAGE_LIMIT; i += 1) {
      limiter.tryConsume(1, START + i * 100);
    }
    // still inside the window of the first attempt.
    expect(limiter.tryConsume(1, START + CHAT_MESSAGE_WINDOW_MS - 1)).toBe(false);
    // the first attempt is now older than 10 seconds.
    expect(limiter.tryConsume(1, START + CHAT_MESSAGE_WINDOW_MS + 1)).toBe(true);
  });

  // a refused attempt does not count, so clicking again and again never makes the wait longer.
  it('does not store refused attempts', () => {
    for (let i = 0; i < CHAT_MESSAGE_LIMIT; i += 1) {
      limiter.tryConsume(1, START);
    }
    for (let i = 0; i < 50; i += 1) {
      limiter.tryConsume(1, START + 5_000);
    }
    expect(limiter.tryConsume(1, START + CHAT_MESSAGE_WINDOW_MS + 1)).toBe(true);
  });

  // the room limit: 30 pass, the 31st is refused, and it opens again after the window.
  it('allows 30 room events in 10 seconds and refuses the 31st', () => {
    for (let i = 0; i < CHAT_ROOM_EVENT_LIMIT; i += 1) {
      expect(limiter.tryConsumeRoomEvent(1, START)).toBe(true);
    }
    expect(limiter.tryConsumeRoomEvent(1, START)).toBe(false);
    expect(limiter.tryConsumeRoomEvent(1, START + CHAT_ROOM_EVENT_WINDOW_MS + 1)).toBe(true);
  });

  // the two limits are counted apart.
  it('does not let room events use up messages', () => {
    for (let i = 0; i < CHAT_ROOM_EVENT_LIMIT; i += 1) {
      limiter.tryConsumeRoomEvent(1, START);
    }
    expect(limiter.tryConsume(1, START)).toBe(true);
  });

  // each person has their own count.
  it('counts each person on their own', () => {
    for (let i = 0; i < CHAT_MESSAGE_LIMIT; i += 1) {
      limiter.tryConsume(1, START);
    }
    expect(limiter.tryConsume(1, START)).toBe(false);
    expect(limiter.tryConsume(2, START)).toBe(true);
  });
});
