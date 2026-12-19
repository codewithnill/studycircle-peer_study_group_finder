// imports: nestjs errors, so the tests can throw the same kinds the services throw.
import {
  ConflictException,
  HttpException,
  InternalServerErrorException,
  NotFoundException,
  type LoggerService,
} from '@nestjs/common';
// imports: the error tools under test.
import { ChatValidationError, toChatErrorReply } from './chat-errors';

// "describe" groups the tests for one thing. here: the chat error replies.
describe('toChatErrorReply', () => {
  // the fake logger function, kept in its own variable (lint rule "unbound-method").
  let logError: jest.Mock;
  // the fake logger.
  let logger: LoggerService;

  beforeEach(() => {
    logError = jest.fn();
    logger = { error: logError, log: jest.fn(), warn: jest.fn() } as unknown as LoggerService;
  });

  // a validation error gives 400 with every field problem.
  it('turns a validation error into 400 with the field list', () => {
    const error = new ChatValidationError([{ field: 'body', message: 'body should not be empty' }]);

    expect(toChatErrorReply(error, logger)).toEqual({
      status_code: 400,
      message: 'Validation failed',
      errors: [{ field: 'body', message: 'body should not be empty' }],
    });
  });

  // a service rule keeps its own status and sentence, the same as on the http routes.
  it('keeps the status and sentence of a service rule', () => {
    expect(toChatErrorReply(new NotFoundException('This group does not exist'), logger)).toEqual({
      status_code: 404,
      message: 'This group does not exist',
      errors: [],
    });
    expect(toChatErrorReply(new ConflictException('Messages cannot be sent in an archived group'), logger)).toEqual({
      status_code: 409,
      message: 'Messages cannot be sent in an archived group',
      errors: [],
    });
    expect(logError).not.toHaveBeenCalled();
  });

  // safety: a server error never shows its own text. it is logged instead.
  it('hides the text of a server error and logs it', () => {
    const reply = toChatErrorReply(new InternalServerErrorException('database password is wrong'), logger);

    expect(reply).toEqual({ status_code: 500, message: 'Something went wrong on our side', errors: [] });
    expect(logError).toHaveBeenCalled();
  });

  // an error with no plain sentence becomes the generic 500.
  it('gives the generic 500 for an error with no plain sentence', () => {
    const reply = toChatErrorReply(new HttpException({ message: ['a', 'b'] }, 400), logger);

    expect(reply).toEqual({ status_code: 500, message: 'Something went wrong on our side', errors: [] });
  });

  // safety: an unknown error (a bug, a database outage) gives the generic 500 and is logged.
  it('gives the generic 500 for an unknown error and logs it', () => {
    const reply = toChatErrorReply(new Error('connection refused at 127.0.0.1:5432'), logger);

    expect(reply).toEqual({ status_code: 500, message: 'Something went wrong on our side', errors: [] });
    expect(JSON.stringify(reply).includes('5432')).toBe(false);
    expect(logError).toHaveBeenCalled();
  });
});
