// this file turns an input class (a "dto") into a description that swagger understands.
// the rules are read from the class-validator decorators on the class, so they are written in one place only.
// a new field or a changed limit shows up on the docs page by itself.

// borrows the store where class-validator keeps every check, and the names of the kinds of checks.
import { getMetadataStorage, ValidationTypes } from 'class-validator';

// the words of one value description. the names follow the openapi standard, which swagger reads.
export interface SchemaObject {
  type?: string;
  format?: string;
  description?: string;
  enum?: string[];
  minLength?: number;
  maxLength?: number;
  minimum?: number;
  maximum?: number;
  minItems?: number;
  maxItems?: number;
  items?: object;
}

// any class. it is only used to look up its rules.
export type DtoClass = abstract new (...args: never[]) => object;

// a description of a whole input: every field, and the names of the fields that must be sent.
export interface ObjectSchema {
  properties: Record<string, SchemaObject>;
  required: string[];
}

// the input class of each item inside a list field. class-validator does not keep this, so it is given by hand.
export type ItemClasses = Record<string, DtoClass>;

// turns a name like "maxSize" into "max_size", which is the spelling a caller sends.
export function toSnakeCase(name: string): string {
  // each capital letter becomes "_" and the small letter.
  return name.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);
}

// adds one check to the description of one field.
function applyCheck(schema: SchemaObject, name: string, values: unknown[], message: unknown): void {
  // "values" holds the limits that were written inside the decorator.
  const [first, second] = values;
  // lengths mean characters for text. on a list, "each" checks are handled by the caller.
  switch (name) {
    case 'isString':
    case 'isNotEmpty':
      schema.type ??= 'string';
      break;
    case 'isInt':
      schema.type = 'integer';
      break;
    case 'isBoolean':
      schema.type = 'boolean';
      break;
    case 'isArray':
      schema.type = 'array';
      break;
    case 'isEmail':
      Object.assign(schema, { type: 'string', format: 'email' });
      break;
    case 'isUrl':
      Object.assign(schema, { type: 'string', format: 'uri' });
      break;
    case 'isISO8601':
    case 'isIso8601':
      schema.type = 'string';
      break;
    case 'isCursorId':
      Object.assign(schema, { type: 'string', description: 'an id written as digits' });
      break;
    case 'maxLength':
      schema.maxLength = first as number;
      break;
    case 'minLength':
      schema.minLength = first as number;
      break;
    case 'isLength':
      Object.assign(schema, { minLength: first as number, maxLength: second as number });
      break;
    case 'min':
      schema.minimum = first as number;
      break;
    case 'max':
      schema.maximum = first as number;
      break;
    case 'arrayMinSize':
      schema.minItems = first as number;
      break;
    case 'arrayMaxSize':
      schema.maxItems = first as number;
      break;
    case 'arrayNotEmpty':
      schema.minItems ??= 1;
      break;
    case 'isIn':
      Object.assign(schema, { type: 'string', enum: first as string[] });
      break;
    case 'isEnum':
      Object.assign(schema, { type: 'string', enum: Object.values(first as object) });
      break;
    case 'matches':
      schema.type ??= 'string';
      // the friendly rule sentence is shown, because a raw pattern is hard to read.
      if (typeof message === 'string') {
        schema.description = [schema.description, message].filter(Boolean).join('. ');
      }
      break;
    default:
      break;
  }
}

// reads every rule of one input class, including the rules it takes over from a parent class.
export function describeDto(dto: DtoClass, itemClasses: ItemClasses = {}): ObjectSchema {
  const storage = getMetadataStorage();
  // the two "false" and the empty text mean: no special groups, give every rule.
  const checks = storage.getTargetValidationMetadatas(dto, '', false, false);
  const properties: Record<string, SchemaObject> = {};
  // fields that may be left out.
  const optional = new Set<string>();

  for (const check of checks) {
    const field = check.propertyName;
    const schema = (properties[field] ??= {});
    // "optional" and "check only when" decorators are stored as conditions.
    if (check.type === ValidationTypes.CONDITIONAL_VALIDATION) {
      optional.add(field);
      continue;
    }
    // a normal decorator keeps its name in a second list.
    const name = check.constraintCls
      ? storage.getTargetValidatorConstraints(check.constraintCls)[0]?.name
      : undefined;
    if (!name) continue;
    // "each" means the check is for every item of a list, not for the list itself.
    if (check.each) {
      schema.type = 'array';
      const items = (schema.items ??= {}) as SchemaObject;
      applyCheck(items, name, check.constraints ?? [], check.message);
      continue;
    }
    applyCheck(schema, name, check.constraints ?? [], check.message);
  }

  // a list of objects gets the description of its item class.
  for (const [field, itemClass] of Object.entries(itemClasses)) {
    const schema = properties[field];
    if (schema) {
      const item = describeDto(itemClass);
      schema.items = { type: 'object', ...item };
    }
  }

  // the page numbers have no checks, because a wrong value is fixed and not refused.
  for (const field of ['page', 'limit']) {
    if (properties[field]) Object.assign(properties[field], { type: 'integer', minimum: 1 });
  }

  // the caller sends snake_case names, so the names are changed at the end.
  const names = Object.keys(properties);
  return {
    properties: Object.fromEntries(names.map((name) => [toSnakeCase(name), properties[name] as SchemaObject])),
    required: names.filter((name) => !optional.has(name)).map(toSnakeCase),
  };
}
