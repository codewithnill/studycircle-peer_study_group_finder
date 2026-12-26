// imports the tool that turns a plain object into a dto object.
import { plainToInstance } from 'class-transformer';
// imports the tool that runs the check decorators.
import { validate } from 'class-validator';
// imports the four dtos under test.
import { CreateLevelDto } from './create-level.dto';
import { CreateSubjectDto } from './create-subject.dto';
import { UpdateLevelDto } from './update-level.dto';
import { UpdateSubjectDto } from './update-subject.dto';

// gives the names of the fields that failed.
async function badFields(type: new () => object, body: object): Promise<string[]> {
  const errors = await validate(plainToInstance(type, body));
  return errors.map((error) => error.property).sort();
}

// unit tests for the input rules of subjects and levels.
describe('admin lookup dtos', () => {
  // a new item needs its required fields.
  it('asks for the required fields', async () => {
    expect(await badFields(CreateSubjectDto, { name: '   ' })).toEqual(['name']);
    expect(await badFields(CreateLevelDto, {})).toEqual(['description', 'name']);
  });

  // an edit may leave fields out, but must not send null for a required column.
  it('allows an empty edit shape and refuses null', async () => {
    expect(await badFields(UpdateSubjectDto, {})).toEqual([]);
    expect(await badFields(UpdateSubjectDto, { name: null, isActive: 'no' })).toEqual(['isActive', 'name']);
    expect(await badFields(UpdateLevelDto, { description: null, sortOrder: -1 })).toEqual([
      'description',
      'sortOrder',
    ]);
  });
});
