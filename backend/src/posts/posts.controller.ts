// imports: the decorators for the controller, the routes, the status code, and the request parts.
import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Patch, Post, Query } from '@nestjs/common';
// import: "Throttle" sets a rate limit for one route, in place of the default 100 per minute.
import { Throttle } from '@nestjs/throttler';
// import: the decorator that gives the logged-in person, and its type.
import { AuthUser, CurrentUser } from '../auth/decorators/current-user.decorator';
// import: the shared page query shape. it allows only "page" and "limit".
import { PaginationQueryDto } from '../common/pagination/pagination-query.dto';
// import: the safe id pipe. it turns an id from the address into a number, or gives 404.
import { ParseIdPipe } from '../common/pipes/parse-id.pipe';
// import: the 404 message the id pipe uses for a bad group id.
import { GROUP_NOT_FOUND_MESSAGE } from '../groups/groups.constants';
// imports: the input shapes. they are classes, so the validation pipe can check the input against their rules.
import { CreatePostDto } from './dto/create-post.dto';
import { UpdatePostDto } from './dto/update-post.dto';
// import: the 404 message the id pipe uses for a bad post id.
import { POST_NOT_FOUND_MESSAGE } from './posts.constants';
// import: the posts service does the real work.
import { PostsService } from './posts.service';

// one minute in milliseconds, the time window of every rate limit below.
const ONE_MINUTE_MS = 60_000;

// @Controller() with no name means every route below writes its full path itself.
// the routes sit in two places (api shape rules, section 5):
// 1. create and list sit under the group: /groups/:id/posts. there is no global feed, so a post list always needs a group.
// 2. actions on one post use the post id: /posts/:id/..., the same pattern as the session routes.
// the global prefix adds "/api/v1" in front of each path.
@Controller()
// the posts controller. it stays thin on purpose: read the input, call the service, give back the result.
// safety: no route here has @Public(), so the global login guard protects every one of them.
// note: every rate limit counts requests from one address, the same as every other route in the project.
export class PostsController {
  // the constructor receives the posts service from nestjs.
  constructor(private readonly posts: PostsService) {}

  // an active member writes a post. a POST gives 201 by default.
  // @Post('groups/:id/posts') answers to POST /api/v1/groups/12/posts.
  @Post('groups/:id/posts')
  // @Throttle() lowers the limit to 10 calls per minute (decision 14). "ttl" is the window in milliseconds.
  @Throttle({ default: { limit: 10, ttl: ONE_MINUTE_MS } })
  // @CurrentUser() gives the person that the login guard found. @Body() hands over the whole checked body as one dto.
  // safety: the author id comes from the guard and never from the body.
  createPost(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseIdPipe(GROUP_NOT_FOUND_MESSAGE)) groupId: number,
    @Body() dto: CreatePostDto,
  ) {
    return this.posts.createPost(groupId, user.userId, dto);
  }

  // an active member sees one page of the group's posts, pinned posts first.
  // @Get('groups/:id/posts') answers to GET /api/v1/groups/12/posts. it uses the default limit of 100 per minute.
  @Get('groups/:id/posts')
  // @Query() hands over the whole checked query as one dto, never one key by name.
  listPosts(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseIdPipe(GROUP_NOT_FOUND_MESSAGE)) groupId: number,
    @Query() dto: PaginationQueryDto,
  ) {
    return this.posts.listPosts(groupId, user.userId, dto);
  }

  // an active member sees one post.
  // @Get('posts/:id') answers to GET /api/v1/posts/7. the id pipe gives 404 with the post message for a bad id.
  @Get('posts/:id')
  getPost(@CurrentUser() user: AuthUser, @Param('id', new ParseIdPipe(POST_NOT_FOUND_MESSAGE)) postId: number) {
    return this.posts.getPost(postId, user.userId);
  }

  // the author changes their own post.
  // @Patch('posts/:id') answers to PATCH /api/v1/posts/7. PATCH means "change some fields".
  @Patch('posts/:id')
  @Throttle({ default: { limit: 20, ttl: ONE_MINUTE_MS } })
  updatePost(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseIdPipe(POST_NOT_FOUND_MESSAGE)) postId: number,
    @Body() dto: UpdatePostDto,
  ) {
    return this.posts.updatePost(postId, user.userId, dto);
  }

  // the author or the leader deletes a post. the row is not removed: deleted_at is set (a soft delete).
  // @Delete('posts/:id') answers to DELETE /api/v1/posts/7. a DELETE gives 200 by default.
  @Delete('posts/:id')
  @Throttle({ default: { limit: 20, ttl: ONE_MINUTE_MS } })
  deletePost(@CurrentUser() user: AuthUser, @Param('id', new ParseIdPipe(POST_NOT_FOUND_MESSAGE)) postId: number) {
    return this.posts.deletePost(postId, user.userId);
  }

  // the leader pins a post.
  // @Post('posts/:id/pin') answers to POST /api/v1/posts/7/pin. it takes no body.
  @Post('posts/:id/pin')
  // @HttpCode(HttpStatus.OK) gives 200, because this is an action on a post that exists, not a new item.
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 20, ttl: ONE_MINUTE_MS } })
  pinPost(@CurrentUser() user: AuthUser, @Param('id', new ParseIdPipe(POST_NOT_FOUND_MESSAGE)) postId: number) {
    return this.posts.pinPost(postId, user.userId);
  }

  // the leader unpins a post.
  // @Delete('posts/:id/pin') answers to DELETE /api/v1/posts/7/pin. a DELETE gives 200 by default.
  @Delete('posts/:id/pin')
  @Throttle({ default: { limit: 20, ttl: ONE_MINUTE_MS } })
  unpinPost(@CurrentUser() user: AuthUser, @Param('id', new ParseIdPipe(POST_NOT_FOUND_MESSAGE)) postId: number) {
    return this.posts.unpinPost(postId, user.userId);
  }
}
