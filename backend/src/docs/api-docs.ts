// this file builds the swagger page at /api/docs. swagger is a web page that lists every route of an api.
// safety: the page is off unless SWAGGER_ENABLED is "true", and it is always off on the live site.

// borrows the type of a built nestjs app.
import type { INestApplication } from '@nestjs/common';
// borrows the tools that make the list of routes and show it as a web page.
import { DocumentBuilder, OpenAPIObject, SwaggerModule } from '@nestjs/swagger';
// borrows the name of the login cookie.
import { ACCESS_TOKEN_COOKIE } from '../auth/auth.constants';
// borrows the marks that say "no login needed" and "only these account types".
import { IS_PUBLIC_KEY } from '../auth/decorators/public.decorator';
import { ROLES_KEY } from '../auth/decorators/roles.decorator';
// borrows the name of the request id header.
import { REQUEST_ID_HEADER } from '../common/middleware/request-id.middleware';
// borrows the reader of input rules.
import { describeDto } from './api-schema';
// borrows the written description of every route.
import { API_GROUPS, RouteDoc } from './api-routes';

// the address of the page. the raw list is at the same address with "-json" added.
export const API_DOCS_PATH = 'api/docs';

// the limit that every route has when it sets none of its own (see app.module.ts).
const DEFAULT_LIMIT = { limit: 100, ttl: 60_000 };

// the text at the top of the page. it explains the login and the shared reply shapes.
const INTRO = [
  '**Login.** Call `POST /api/v1/auth/login`. The server then sets two HttpOnly cookies',
  '(`access_token` and `refresh_token`). "HttpOnly" means page scripts cannot read them.',
  'The browser sends them by itself, so "Try it out" works after a login. Nothing has to be pasted.',
  'When the access token ends, call `POST /api/v1/auth/refresh`.',
  '',
  '**Replies.** Success is `{ "data": ... }`, and a list also has `"meta"`.',
  'An error is `{ "status_code", "message", "errors" }`. All names are snake_case.',
  'Every reply has an `X-Request-Id` header. The same id is in the server log.',
  '',
  'The live chat uses Socket.IO events and is not a REST route, so it is not listed here.',
].join('\n');

// says whether the page may be shown.
export function isApiDocsOn(env: Record<string, string | undefined>): boolean {
  // safety: both rules must allow it. a forgotten SWAGGER_ENABLED can never open the page on the live site.
  return env['SWAGGER_ENABLED'] === 'true' && env['NODE_ENV'] !== 'production';
}

// writes "100 per minute" or "3 per 10 minutes".
function limitText(limit: number, ttl: number): string {
  const minutes = ttl / 60_000;
  return `${limit} per ${minutes === 1 ? 'minute' : `${minutes} minutes`}`;
}

// reads a mark from a method, or else from its class, the same way the guards do.
function readMark<T>(key: string, handler: object, controller: object): T | undefined {
  return (Reflect.getMetadata(key, handler) ?? Reflect.getMetadata(key, controller)) as T | undefined;
}

// one reply in the list, with the headers that it carries.
function reply(description: string, isError: boolean, extraHeaders: Record<string, unknown> = {}) {
  return {
    description,
    headers: {
      [REQUEST_ID_HEADER]: { schema: { type: 'string' }, description: 'the id of this request' },
      ...extraHeaders,
    },
    // every error has the same three keys.
    ...(isError ? { content: { 'application/json': { schema: { $ref: '#/components/schemas/ApiError' } } } } : {}),
  };
}

// fills in one route: summary, login, input, and replies.
function describeRoute(
  operation: Record<string, unknown>,
  path: string,
  method: string,
  controller: { prototype: object },
  methodName: string,
  doc: RouteDoc,
): void {
  // the real method in the code. its marks tell the login rule, the limit and the status code.
  const handler = (controller.prototype as Record<string, object>)[methodName] as object;
  const isPublic = readMark<boolean>(IS_PUBLIC_KEY, handler, controller) === true;
  const roles = readMark<string[]>(ROLES_KEY, handler, controller);
  const limit = readMark<number>('THROTTLER:LIMITdefault', handler, controller) ?? DEFAULT_LIMIT.limit;
  const ttl = readMark<number>('THROTTLER:TTLdefault', handler, controller) ?? DEFAULT_LIMIT.ttl;
  // nestjs gives 201 for a post and 200 for the rest, unless the code names another number.
  const success = (Reflect.getMetadata('__httpCode__', handler) as number | undefined) ?? (method === 'post' ? 201 : 200);

  operation['summary'] = doc.summary;
  // who may call it, and how often.
  const who = isPublic ? 'no login needed' : roles ? `login as ${roles.join(' or ')}` : 'any logged-in account';
  operation['description'] = `Who: ${who}. Limit: ${limitText(limit, ttl)} from one address.`;
  // the lock sign on the page.
  operation['security'] = isPublic ? [] : [{ [ACCESS_TOKEN_COOKIE]: [] }];

  // the ids in the address are already listed by nestjs. the query fields are added here.
  const parameters = ((operation['parameters'] as { in: string }[] | undefined) ?? []).filter((item) => item.in === 'path');
  const query = doc.query ? describeDto(doc.query) : undefined;
  for (const [name, schema] of Object.entries(query?.properties ?? {})) {
    parameters.push({ in: 'query', name, required: query?.required.includes(name), schema } as never);
  }
  operation['parameters'] = parameters;

  // the input body: json, or a form with a file.
  delete operation['requestBody'];
  if (doc.body || doc.upload) {
    const body = doc.body ? describeDto(doc.body, doc.items) : { properties: {}, required: [] };
    // an upload adds one field that holds the file itself.
    const properties = doc.upload ? { file: { type: 'string', format: 'binary' }, ...body.properties } : body.properties;
    const required = doc.upload ? ['file', ...body.required] : body.required;
    const type = doc.upload ? 'multipart/form-data' : 'application/json';
    operation['requestBody'] = {
      required: true,
      content: { [type]: { schema: { type: 'object', properties, ...(required.length ? { required } : {}) } } },
    };
  }

  // the error replies. the common ones are worked out, and the route's own text replaces the common one.
  const errors: Record<number, string> = {};
  if (doc.body || doc.query || doc.upload) errors[400] = 'The input is wrong, or has a field that is not listed';
  if (!isPublic) errors[401] = 'Not logged in, the login has ended, or the account is suspended or deleted';
  if (roles) errors[403] = 'This account type is not allowed';
  if (path.includes('{')) errors[404] = 'Not found, or not visible to this account';
  if (doc.upload) errors[413] = 'The file is too big';
  errors[429] = `Too many requests (${limitText(limit, ttl)})`;
  Object.assign(errors, doc.errors);

  const responses: Record<string, unknown> = { [success]: reply(doc.ok, false) };
  for (const [status, text] of Object.entries(errors)) {
    // a 429 also says how long to wait.
    const headers = status === '429' ? { 'Retry-After': { schema: { type: 'integer' }, description: 'seconds to wait' } } : {};
    responses[status] = reply(text, true, headers);
  }
  operation['responses'] = responses;
}

// makes the full list of routes.
export function buildApiDocument(app: INestApplication): OpenAPIObject {
  const config = new DocumentBuilder()
    .setTitle('StudyCircle API')
    .setDescription(INTRO)
    .addCookieAuth(ACCESS_TOKEN_COOKIE, { type: 'apiKey', in: 'cookie' }, ACCESS_TOKEN_COOKIE)
    .build();
  // each route gets a fixed name, "ControllerName_methodName", so the descriptions can find it.
  const document = SwaggerModule.createDocument(app, config, {
    operationIdFactory: (controllerKey: string, methodKey: string) => `${controllerKey}_${methodKey}`,
  });

  // the one shape of every error reply.
  document.components ??= {};
  document.components.schemas = {
    ApiError: {
      type: 'object',
      properties: {
        status_code: { type: 'integer' },
        message: { type: 'string' },
        errors: {
          type: 'array',
          items: { type: 'object', properties: { field: { type: 'string' }, message: { type: 'string' } } },
        },
      },
      required: ['status_code', 'message', 'errors'],
    },
  };

  // go through every address and every method on it.
  for (const [path, item] of Object.entries(document.paths)) {
    for (const [method, operation] of Object.entries(item as Record<string, Record<string, unknown>>)) {
      const [controllerName, methodName = ''] = String(operation['operationId']).split('_');
      const group = API_GROUPS.find(({ controller }) => controller.name === controllerName);
      const doc = group?.routes[methodName];
      // a route with no description stays plain. the e2e test fails when that happens.
      if (!group || !doc) continue;
      operation['tags'] = [group.tag];
      describeRoute(operation, path, method, group.controller, methodName, doc);
    }
  }
  return document;
}

// puts the page on the running app.
export function setupApiDocs(app: INestApplication): void {
  SwaggerModule.setup(API_DOCS_PATH, app, buildApiDocument(app));
}
