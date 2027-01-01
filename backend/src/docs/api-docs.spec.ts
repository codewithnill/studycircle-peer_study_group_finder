// these tests check the two small parts of the swagger page. no server is needed.

// borrows the rule that decides whether the page is shown.
import { isApiDocsOn } from './api-docs';
// borrows the reader of input rules.
import { describeDto, toSnakeCase } from './api-schema';
// borrows two real input classes: one with simple fields, and one with a list of objects.
import { CreateGroupDto } from '../groups/dto/create-group.dto';
import { AttendanceRecordDto, MarkAttendanceDto } from '../sessions/dto/mark-attendance.dto';

describe('isApiDocsOn', () => {
  // only the exact word "true" opens the page.
  it('is off by default and on only for true', () => {
    expect(isApiDocsOn({})).toBe(false);
    expect(isApiDocsOn({ SWAGGER_ENABLED: 'yes' })).toBe(false);
    expect(isApiDocsOn({ SWAGGER_ENABLED: 'true' })).toBe(true);
  });

  // safety: the live site never shows it.
  it('stays off on the live site', () => {
    expect(isApiDocsOn({ SWAGGER_ENABLED: 'true', NODE_ENV: 'production' })).toBe(false);
  });
});

describe('describeDto', () => {
  // names are snake_case, and the limits come from the decorators.
  it('reads the rules of an input class', () => {
    const { properties, required } = describeDto(CreateGroupDto);

    expect(properties['max_size']).toMatchObject({ type: 'integer', minimum: 2, maximum: 30 });
    expect(properties['mode']).toMatchObject({ enum: ['online', 'in_person'] });
    expect(required).toContain('title');
    expect(required).not.toContain('topic');
  });

  // a list of objects shows the fields of one item.
  it('describes the items of a list', () => {
    const { properties } = describeDto(MarkAttendanceDto, { records: AttendanceRecordDto });

    expect(properties['records']?.items).toMatchObject({ required: ['user_id', 'attended'] });
  });

  it('changes a name to snake_case', () => {
    expect(toSnakeCase('membersCanPost')).toBe('members_can_post');
  });
});
