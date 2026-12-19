// import: "plainToInstance" turns a plain object into an object of a dto class, so the class-validator rules can run.
// it also runs the @Transform() functions (like trimming the message body).
import { plainToInstance } from 'class-transformer';
// imports: "validate" runs every rule of a dto object. "ValidationError" is the shape of one failed field.
import { validate, type ValidationError } from 'class-validator';
// import: the error that carries the field problems, and the shape of one item.
import { ChatErrorItem, ChatValidationError } from './chat-errors';
// import: the sentence for data that is not an object at all.
import { CHAT_BAD_PAYLOAD_MESSAGE } from './chat.constants';

// key names that are never copied from the incoming data.
// safety: these three names can change how every object in javascript behaves (an attack called prototype pollution).
// the http snake-to-camel pipe drops them too (api shape rules, section 5).
const BLOCKED_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

// changes one snake_case key into camelCase: "group_id" becomes "groupId".
function snakeToCamel(key: string): string {
  return key.replace(/_([a-z0-9])/g, (_match, letter: string) => letter.toUpperCase());
}

// changes one camelCase key back into snake_case: "groupId" becomes "group_id".
// it is used for the field names in error replies, so the person sees the same name they sent.
function camelToSnake(key: string): string {
  return key.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);
}

// checks that a value is a plain object like { "group_id": 26 }, not null, a list, a text, or a number.
function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

// turns the class-validator results into the "errors" list of the reply.
// each message starts with the snake_case field name, like on the http routes ("group_id must be an integer number").
function toErrorItems(results: ValidationError[]): ChatErrorItem[] {
  const items: ChatErrorItem[] = [];
  for (const result of results) {
    // the field name the person sent, in snake_case.
    const field = camelToSnake(result.property);
    // "constraints" holds one message per failed rule, like { isInt: 'groupId must be an integer number' }.
    for (const message of Object.values(result.constraints ?? {})) {
      // class-validator writes the camelCase name inside each message ("groupId must be ...",
      // "property userId should not exist"), so every copy of it is swapped for the snake_case name.
      items.push({ field, message: message.split(result.property).join(field) });
    }
  }
  return items;
}

// reads and checks the data of one chat event against a dto class, and gives the checked dto object.
// socket events do not pass through the global http pipes (snake-to-camel and validation),
// so this function does the same two jobs for chat:
//   1. change the snake_case keys to camelCase, and drop the dangerous keys.
//   2. run the dto rules, refuse unknown keys, and list every problem with its snake_case field name.
// it throws ChatValidationError when anything is wrong.
export async function parseChatPayload<T extends object>(dtoClass: new () => T, raw: unknown): Promise<T> {
  // the data must be an object. anything else cannot be read at all.
  if (!isPlainObject(raw)) {
    throw new ChatValidationError([], CHAT_BAD_PAYLOAD_MESSAGE);
  }

  // copy the keys one by one into a fresh object, in camelCase, without the blocked keys.
  // "Object.create(null)" makes an object with no hidden parent, so no key can reach the shared object behaviour.
  const camel: Record<string, unknown> = Object.create(null) as Record<string, unknown>;
  for (const [key, value] of Object.entries(raw)) {
    if (!BLOCKED_KEYS.has(key)) {
      camel[snakeToCamel(key)] = value;
    }
  }

  // build the dto object. this also runs the @Transform() functions, like trimming the body.
  const dto = plainToInstance(dtoClass, camel);

  // run the rules.
  // "whitelist" plus "forbidNonWhitelisted" refuse any key the dto does not list, the same as the http routes
  // (api shape rules, section 3, rule 5). this stops a sneaky extra field like "user_id".
  const results = await validate(dto, { whitelist: true, forbidNonWhitelisted: true });
  if (results.length > 0) {
    throw new ChatValidationError(toErrorItems(results));
  }

  return dto;
}
