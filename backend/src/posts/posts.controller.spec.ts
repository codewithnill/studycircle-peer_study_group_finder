// import: the type of the logged-in person, so the fake person below has the right shape.
import { AuthUser } from '../auth/decorators/current-user.decorator';
// import: the controller under test.
import { PostsController } from './posts.controller';
// import: the service type. a small fake stands in for it, so these tests check only that the controller passes things on.
import { PostsService } from './posts.service';

// the logged-in person in every test. only the id matters to the controller.
const USER = { userId: 7 } as AuthUser;

// "describe" groups the tests for one thing. here: the posts controller.
// the controller holds no rules, so each test only checks that it calls the right service method
// with the person's id from the login and gives back what the service gives back.
describe('PostsController', () => {
  // every fake service method, each kept in its own variable (lint rule "unbound-method").
  let createPost: jest.Mock;
  let listPosts: jest.Mock;
  let getPost: jest.Mock;
  let updatePost: jest.Mock;
  let deletePost: jest.Mock;
  let pinPost: jest.Mock;
  let unpinPost: jest.Mock;
  // the controller under test.
  let controller: PostsController;

  // "beforeEach" runs before every test, so each test starts with clean fakes.
  beforeEach(() => {
    createPost = jest.fn().mockResolvedValue('created');
    listPosts = jest.fn().mockResolvedValue('list');
    getPost = jest.fn().mockResolvedValue('one post');
    updatePost = jest.fn().mockResolvedValue('updated');
    deletePost = jest.fn().mockResolvedValue('deleted');
    pinPost = jest.fn().mockResolvedValue('pinned');
    unpinPost = jest.fn().mockResolvedValue('unpinned');

    controller = new PostsController({
      createPost,
      listPosts,
      getPost,
      updatePost,
      deletePost,
      pinPost,
      unpinPost,
    } as unknown as PostsService);
  });

  // the two group routes pass the group id from the address and the person's id from the login.
  it('passes the group id and the user id to create and list', async () => {
    const body = { body: 'Bring a calculator.' };
    const query = { page: '2' };

    await expect(controller.createPost(USER, 12, body)).resolves.toBe('created');
    await expect(controller.listPosts(USER, 12, query)).resolves.toBe('list');

    expect(createPost).toHaveBeenCalledWith(12, 7, body);
    expect(listPosts).toHaveBeenCalledWith(12, 7, query);
  });

  // the routes on one post pass the post id from the address and the person's id from the login.
  it('passes the post id and the user id to every post route', async () => {
    const editBody = { body: 'New words' };

    await expect(controller.getPost(USER, 5)).resolves.toBe('one post');
    await expect(controller.updatePost(USER, 5, editBody)).resolves.toBe('updated');
    await expect(controller.deletePost(USER, 5)).resolves.toBe('deleted');
    await expect(controller.pinPost(USER, 5)).resolves.toBe('pinned');
    await expect(controller.unpinPost(USER, 5)).resolves.toBe('unpinned');

    expect(getPost).toHaveBeenCalledWith(5, 7);
    expect(updatePost).toHaveBeenCalledWith(5, 7, editBody);
    expect(deletePost).toHaveBeenCalledWith(5, 7);
    expect(pinPost).toHaveBeenCalledWith(5, 7);
    expect(unpinPost).toHaveBeenCalledWith(5, 7);
  });
});
