// imports the tool that turns a plain object into a dto, running the cleaners.
import { plainToInstance } from 'class-transformer';
// imports the tool that runs the checks of a dto.
import { validateSync } from 'class-validator';
// imports the two shapes under test.
import { CreateSubjectDto } from './create-subject.dto';
import { UpdateSubjectDto } from './update-subject.dto';

// gives the error messages of the course code field.
function codeErrors(shape: typeof CreateSubjectDto | typeof UpdateSubjectDto, courseCode: string): string[] {
  const dto = plainToInstance(shape as typeof CreateSubjectDto, { name: 'Algebra', courseCode });
  const problem = validateSync(dto).find((error) => error.property === 'courseCode');
  return Object.values(problem?.constraints ?? {});
}

// unit tests for the capital letter rule.
describe('subject course code', () => {
  // small letters are refused when adding and when editing.
  it('refuses small letters', () => {
    const message = 'Use capital letters in the course code, for example CSC3215.';
    expect(codeErrors(CreateSubjectDto, 'csc3215')).toEqual([message]);
    expect(codeErrors(UpdateSubjectDto, 'Csc3215')).toEqual([message]);
  });

  // capitals, numbers, spaces, hyphens and an empty box are fine.
  it('accepts capitals, numbers, signs and an empty box', () => {
    for (const code of ['CSC3215', 'EEE-2215', 'MAT 101', '']) {
      expect(codeErrors(CreateSubjectDto, code)).toEqual([]);
    }
  });
});
