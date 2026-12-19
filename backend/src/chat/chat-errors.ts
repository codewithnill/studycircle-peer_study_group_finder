// imports: the base class of nestjs errors (NotFoundException and friends), and the logger type.
import { HttpException, type LoggerService } from '@nestjs/common';
// import: the shared chat messages.
import { CHAT_SERVER_ERROR_MESSAGE, CHAT_VALIDATION_MESSAGE } from './chat.constants';

// one item in the "errors" list: which field was wrong and why. the same shape as on the http routes.
export interface ChatErrorItem {
  field: string;
  message: string;
}

// the error reply of a chat event, with the same three keys as every http error (api shape rules, section 3).
// the keys are already in snake_case, because socket replies do not pass through the http response interceptor.
export interface ChatErrorReply {
  status_code: number;
  message: string;
  errors: ChatErrorItem[];
}

// the error thrown when the data of a chat event fails its checks.
// it carries the list of field problems, so the reply can name each field, like the http validation errors.
export class ChatValidationError extends Error {
  // the constructor saves the field list and the main sentence.
  constructor(
    public readonly errors: ChatErrorItem[],
    message: string = CHAT_VALIDATION_MESSAGE,
  ) {
    super(message);
    // the name helps when the error shows up in a log.
    this.name = 'ChatValidationError';
  }
}

// builds the three-key error reply in one place.
function errorReply(statusCode: number, message: string, errors: ChatErrorItem[] = []): ChatErrorReply {
  return { status_code: statusCode, message, errors };
}

// finds the text message inside a nestjs error, or gives null when there is no plain text.
function readHttpMessage(error: HttpException): string | null {
  const response = error.getResponse();
  // the error was made with a text, like new NotFoundException('This group does not exist').
  if (typeof response === 'string') {
    return response;
  }
  // the error was made with an object that holds a text message.
  const message = (response as { message?: unknown }).message;
  return typeof message === 'string' ? message : null;
}

// turns any error from a chat event into a safe three-key reply.
// the services throw the same nestjs errors as the http routes (404, 409, ...), so one service rule
// gives the same status and the same sentence on http and on chat.
// safety: an unknown error never shows its own text. it is logged, and the person gets the generic 500 sentence.
export function toChatErrorReply(error: unknown, logger: LoggerService): ChatErrorReply {
  // a field check failed: 400 with every field problem listed.
  if (error instanceof ChatValidationError) {
    return errorReply(400, error.message, error.errors);
  }

  // a known service rule (404 group not found, 409 archived group, 401 login ended, ...).
  if (error instanceof HttpException) {
    const status = error.getStatus();
    const message = readHttpMessage(error);
    // a server problem, or an error with no plain sentence, never shows its own details.
    if (status >= 500 || message === null) {
      logger.error(`chat event failed with ${status}`, error.stack);
      return errorReply(status >= 500 ? status : 500, CHAT_SERVER_ERROR_MESSAGE);
    }
    return errorReply(status, message);
  }

  // anything else (a database outage, a bug) is a server problem.
  logger.error('chat event failed', error instanceof Error ? error.stack : String(error));
  return errorReply(500, CHAT_SERVER_ERROR_MESSAGE);
}
