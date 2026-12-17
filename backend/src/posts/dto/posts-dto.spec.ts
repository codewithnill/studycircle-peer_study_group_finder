// import: "reflect-metadata" adds the metadata tools that the class-transformer decorators may need.
// nestjs loads it by itself in the real app, but this test builds the dtos without nestjs, so it is loaded here.
import 'reflect-metadata';
// import: "plainToInstance" turns a plain object into an instance of a dto class, the same way the validation pipe does.
// this step also runs the @Transform() decorators.
import { plainToInstance } from 'class-transformer';
// import: "validate" runs every check decorator of a dto and gives back a list of failed fields.
import { validate } from 'class-validator';
// imports: the two post dtos under test.
import { CreatePostDto } from './create-post.dto';
import { UpdatePostDto } from './update-post.dto';

// runs the same steps as the global validation pipe and gives back the names of the fields that failed.
// "whitelist" and "forbidNonWhitelisted" make an unknown key fail too, like the real pipe.
async function failedFields(dtoClass: new () => object, body: object): Promise<string[]> {
  const dto = plainToInstance(dtoClass, body);
  const errors = await validate(dto, { whitelist: true, forbidNonWhitelisted: true });
  return errors.map((error) => error.property);
}

// "describe" groups the tests for one thing. here: the two post dtos.
describe('post dtos', () => {
  describe('CreatePostDto', () => {
    // the happy path: a body alone, and a body with a title.
    it('accepts a body alone and a body with a title', async () => {
      expect(await failedFields(CreatePostDto, { body: 'Bring a calculator.' })).toEqual([]);
      expect(await failedFields(CreatePostDto, { title: 'Exam tips', body: 'Bring a calculator.' })).toEqual([]);
    });

    // the body is required, is trimmed first, and must fit 2000 characters.
    it('refuses a missing body, a body of spaces, a body over 2000 characters, and a number', async () => {
      for (const body of [undefined, '    ', 'a'.repeat(2001), 42]) {
        expect(await failedFields(CreatePostDto, { body })).toEqual(['body']);
      }
    });

    // a body of exactly 2000 characters is fine.
    it('accepts a body of exactly 2000 characters', async () => {
      expect(await failedFields(CreatePostDto, { body: 'a'.repeat(2000) })).toEqual([]);
    });

    // the title must fit the 150 column.
    it('refuses a title over 150 characters', async () => {
      expect(await failedFields(CreatePostDto, { title: 'a'.repeat(151), body: 'Hello' })).toEqual(['title']);
    });

    // safety: a client cannot pin its own post or pick another author.
    it('refuses is_pinned and author_id', async () => {
      expect(await failedFields(CreatePostDto, { body: 'Hello', isPinned: true })).toEqual(['isPinned']);
      expect(await failedFields(CreatePostDto, { body: 'Hello', authorId: 1 })).toEqual(['authorId']);
    });

    // an empty title becomes null, and the body loses its outer spaces.
    it('turns an empty title into null and trims the body', async () => {
      const dto = plainToInstance(CreatePostDto, { title: '   ', body: '  Hello  ' });
      expect(await validate(dto)).toEqual([]);
      expect(dto.title).toBeNull();
      expect(dto.body).toBe('Hello');
    });
  });

  describe('UpdatePostDto', () => {
    // an empty body passes the dto. the service then answers "nothing to update".
    it('accepts an empty body, a new body alone, and a cleared title', async () => {
      expect(await failedFields(UpdatePostDto, {})).toEqual([]);
      expect(await failedFields(UpdatePostDto, { body: 'New words' })).toEqual([]);
      expect(await failedFields(UpdatePostDto, { title: null })).toEqual([]);
    });

    // the body may be missing, but never null or empty.
    it('refuses a null body and a body of spaces', async () => {
      expect(await failedFields(UpdatePostDto, { body: null })).toEqual(['body']);
      expect(await failedFields(UpdatePostDto, { body: '   ' })).toEqual(['body']);
    });

    // safety: the pin can never change through the edit route.
    it('refuses is_pinned', async () => {
      expect(await failedFields(UpdatePostDto, { isPinned: true })).toEqual(['isPinned']);
    });
  });
});
