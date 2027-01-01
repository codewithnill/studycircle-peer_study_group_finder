// this file describes every route of the api for the swagger page, grouped by controller.
// only words are written here. the login rule, the limit, the status code and the input rules are read from the code.
// a new route must get an entry here, or the e2e test fails.

// borrows the controllers, so each description points at a real class. a renamed class then breaks the build.
import { AppController } from '../app.controller';
import { AuthController } from '../auth/auth.controller';
import { AccountController } from '../auth/account.controller';
import { UsersController } from '../users/users.controller';
import { PhotosController } from '../users/photos/photos.controller';
import { LookupsController } from '../lookups/lookups.controller';
import { GroupsController } from '../groups/groups.controller';
import { MyGroupsController } from '../groups/my-groups.controller';
import { GroupMembersController } from '../groups/group-members.controller';
import { JoinRequestsController } from '../join-requests/join-requests.controller';
import { SessionsController } from '../sessions/sessions.controller';
import { PostsController } from '../posts/posts.controller';
import { FilesController } from '../files/files.controller';
import { MessagesController } from '../chat/messages.controller';
import { InboxController } from '../chat/inbox.controller';
import { NotificationsController } from '../notifications/notifications.controller';
import { ReviewsController } from '../reviews/reviews.controller';
import { ReportsController } from '../reports/reports.controller';
import { ContactController } from '../contact/contact.controller';
import { AdminController } from '../admin/admin.controller';
import { AdminLookupsController } from '../admin/admin-lookups.controller';
import { AdminModerationController } from '../admin/admin-moderation.controller';
import { AdminImpactController } from '../admin/admin-impact.controller';
// borrows the input classes, whose rules are shown on the page.
import { CreateLevelDto } from '../admin/dto/create-level.dto';
import { CreateSubjectDto } from '../admin/dto/create-subject.dto';
import { DashboardTrendsDto } from '../admin/dto/dashboard-trends.dto';
import { ListGroupsDto } from '../admin/dto/list-groups.dto';
import { ListSubjectsDto } from '../admin/dto/list-subjects.dto';
import { ListUsersDto } from '../admin/dto/list-users.dto';
import { DismissReportDto, ListActionsDto, ListReportsDto, ModerationReasonDto, ResolveReportDto } from '../admin/dto/moderation.dto';
import { UpdateLevelDto } from '../admin/dto/update-level.dto';
import { UpdateSubjectDto } from '../admin/dto/update-subject.dto';
import { ChangeEmailDto } from '../auth/dto/change-email.dto';
import { ChangePasswordDto } from '../auth/dto/change-password.dto';
import { ForgotPasswordDto } from '../auth/dto/forgot-password.dto';
import { LinkTokenDto } from '../auth/dto/link-token.dto';
import { LoginDto } from '../auth/dto/login.dto';
import { RegisterDto } from '../auth/dto/register.dto';
import { ResetPasswordDto } from '../auth/dto/reset-password.dto';
import { InboxQueryDto } from '../chat/dto/inbox-query.dto';
import { CursorQueryDto } from '../common/pagination/cursor-query.dto';
import { PaginationQueryDto } from '../common/pagination/pagination-query.dto';
import { SendContactDto } from '../contact/dto/send-contact.dto';
import { SendMemberContactDto } from '../contact/dto/send-member-contact.dto';
import { UploadFileDto } from '../files/dto/upload-file.dto';
import { CreateGroupDto } from '../groups/dto/create-group.dto';
import { HandoverLeadershipDto } from '../groups/dto/handover-leadership.dto';
import { SearchGroupsDto } from '../groups/dto/search-groups.dto';
import { UpdateGroupDto } from '../groups/dto/update-group.dto';
import { EditedAnswerDto, NewAnswerDto } from '../join-requests/dto/join-answer.dto';
import { RejectJoinRequestDto } from '../join-requests/dto/reject-join-request.dto';
import { SendJoinRequestDto } from '../join-requests/dto/send-join-request.dto';
import { UpdateAnswersDto } from '../join-requests/dto/update-answers.dto';
import { ListNotificationsDto } from '../notifications/dto/list-notifications.dto';
import { CreatePostDto } from '../posts/dto/create-post.dto';
import { UpdatePostDto } from '../posts/dto/update-post.dto';
import { CreateReportDto } from '../reports/dto/create-report.dto';
import { CreateReviewDto, UpdateReviewDto } from '../reviews/dto/review.dto';
import { CancelSessionDto } from '../sessions/dto/cancel-session.dto';
import { CreateSessionDto } from '../sessions/dto/create-session.dto';
import { ListGroupSessionsDto } from '../sessions/dto/list-group-sessions.dto';
import { AttendanceRecordDto, MarkAttendanceDto } from '../sessions/dto/mark-attendance.dto';
import { UpdateSessionDto } from '../sessions/dto/update-session.dto';
import { AddSubjectDto } from '../users/dto/add-subject.dto';
import { UpdateProfileDto } from '../users/dto/update-profile.dto';
// borrows the type of an input class and of the list item classes.
import type { DtoClass, ItemClasses } from './api-schema';

// the words and input classes of one route.
export interface RouteDoc {
  // what the route does.
  summary: string;
  // what a successful reply holds, inside "data".
  ok: string;
  // the class of the json body.
  body?: DtoClass;
  // the class of the values after "?" in the address.
  query?: DtoClass;
  // true when the body is a form with a file.
  upload?: boolean;
  // the item classes of list fields.
  items?: ItemClasses;
  // error texts that are special to this route, by status code.
  errors?: Record<number, string>;
}

// one controller: the heading on the page, and its routes by method name.
export interface ApiGroup {
  controller: { name: string; prototype: object };
  tag: string;
  routes: Record<string, RouteDoc>;
}

// every controller of the api.
export const API_GROUPS: ApiGroup[] = [
  // the health check.
  {
    controller: AppController,
    tag: 'Health',
    routes: {
    getHello: {
      summary: 'Check that the server is running',
      ok: 'A short hello text',
    },
    },
  },
  // sign up, login, and logout.
  {
    controller: AuthController,
    tag: 'Auth',
    routes: {
    register: {
      summary: 'Create a student account',
      ok: 'The new account (id, name, email, role)',
      body: RegisterDto,
      errors: {
        409: 'This email is already registered',
      },
    },
    login: {
      summary: 'Log in. Sets the two login cookies',
      ok: 'The account. With remember_me the cookies stay after the browser closes',
      body: LoginDto,
      errors: {
        401: 'Email or password is not correct',
      },
    },
    refresh: {
      summary: 'Get new login cookies with the refresh_token cookie',
      ok: 'data is null, and new cookies are set',
      errors: {
        401: 'The session is not valid. The cookies are cleared',
      },
    },
    logout: {
      summary: 'Log out and clear the cookies',
      ok: 'data is null',
    },
    me: {
      summary: 'Read the logged-in account',
      ok: 'The account (id, name, email, role)',
    },
    },
  },
  // password and email changes.
  {
    controller: AccountController,
    tag: 'Auth account',
    routes: {
    forgotPassword: {
      summary: 'Ask for a password reset link by email',
      ok: 'Always the same reply, so nobody learns which emails exist',
      body: ForgotPasswordDto,
    },
    resetPassword: {
      summary: 'Set a new password with the link token',
      ok: 'data is null. Every login of the person ends',
      body: ResetPasswordDto,
      errors: {
        400: 'The link is not valid or has expired, or the new password is not allowed',
      },
    },
    checkResetLink: {
      summary: 'Check that a reset link still works',
      ok: 'data is null',
      body: LinkTokenDto,
      errors: {
        400: 'The link is not valid or has expired',
      },
    },
    changePassword: {
      summary: 'Change the password while logged in',
      ok: 'data is null. Other logins end and new cookies are set',
      body: ChangePasswordDto,
      errors: {
        400: 'The current password is wrong, or the new one is the same or not allowed',
      },
    },
    changeEmail: {
      summary: 'Ask to change the email',
      ok: 'data is null. A confirm link is sent to the new address',
      body: ChangeEmailDto,
      errors: {
        400: 'The current password is wrong, or the email is the same',
        409: 'This email is already registered',
        503: 'The email could not be sent',
      },
    },
    checkEmailChangeLink: {
      summary: 'Check that an email change link still works',
      ok: 'data is null',
      body: LinkTokenDto,
      errors: {
        400: 'The link is not valid or has expired',
      },
    },
    confirmEmailChange: {
      summary: 'Change the email with the link token',
      ok: 'data is null. Every login ends',
      body: LinkTokenDto,
      errors: {
        400: 'The link is not valid or has expired',
        409: 'This email is already registered',
      },
    },
    },
  },
  // own and public profiles.
  {
    controller: UsersController,
    tag: 'Profiles',
    routes: {
    getOwnProfile: {
      summary: 'Read the own profile',
      ok: 'The profile, with subjects and created_at',
    },
    updateOwnProfile: {
      summary: 'Change the own profile',
      ok: 'The changed profile',
      body: UpdateProfileDto,
      errors: {
        400: 'Wrong input, or nothing to change',
      },
    },
    addSubject: {
      summary: 'Add a subject of interest',
      ok: 'The changed list of subjects',
      body: AddSubjectDto,
      errors: {
        404: 'This subject does not exist',
        409: 'The subject is already added, or the list is full',
      },
    },
    removeSubject: {
      summary: 'Remove a subject of interest',
      ok: 'data is null',
      errors: {
        404: 'This subject is not in the list',
      },
    },
    getPublicProfile: {
      summary: 'Read the public profile of a person',
      ok: 'The profile, without email or role',
      errors: {
        404: 'This profile does not exist',
      },
    },
    },
  },
  // profile and cover photos.
  {
    controller: PhotosController,
    tag: 'Photos',
    routes: {
    setAvatar: {
      summary: 'Upload the profile photo (PNG or JPEG)',
      ok: 'avatar_url',
      upload: true,
      errors: {
        400: 'No file, or not a readable PNG or JPEG',
      },
    },
    setCover: {
      summary: 'Upload the cover photo (PNG or JPEG)',
      ok: 'cover_url',
      upload: true,
      errors: {
        400: 'No file, or not a readable PNG or JPEG',
      },
    },
    removeAvatar: {
      summary: 'Remove the profile photo',
      ok: 'data is null',
      errors: {
        404: 'This photo does not exist',
      },
    },
    removeCover: {
      summary: 'Remove the cover photo',
      ok: 'data is null',
      errors: {
        404: 'This photo does not exist',
      },
    },
    getAvatar: {
      summary: 'Read a profile photo',
      ok: 'A JPEG picture',
      errors: {
        404: 'This photo does not exist',
      },
    },
    getCover: {
      summary: 'Read a cover photo',
      ok: 'A JPEG picture',
      errors: {
        404: 'This photo does not exist',
      },
    },
    },
  },
  // the lists for forms.
  {
    controller: LookupsController,
    tag: 'Subjects and levels',
    routes: {
    listSubjects: {
      summary: 'List the subjects that can be picked',
      ok: 'id, name, category, course_code',
    },
    listLevels: {
      summary: 'List the levels that can be picked',
      ok: 'id, name, description',
    },
    },
  },
  // create, search, and manage study groups.
  {
    controller: GroupsController,
    tag: 'Groups',
    routes: {
    createGroup: {
      summary: 'Create a group. The caller becomes the leader',
      ok: 'The new group',
      body: CreateGroupDto,
      errors: {
        400: 'Wrong input, a past exam date, or a missing location',
        404: 'The subject or level does not exist',
      },
    },
    searchGroups: {
      summary: 'Search open groups',
      ok: 'A page of groups, with seats_left',
      query: SearchGroupsDto,
      errors: {
        400: 'Wrong filter, or exam_from is after exam_to',
      },
    },
    getGroup: {
      summary: 'Read one group',
      ok: 'The group, with member_count and seats_left',
      errors: {
        404: 'This group does not exist',
      },
    },
    updateGroup: {
      summary: 'Change a group',
      ok: 'The changed group',
      body: UpdateGroupDto,
      errors: {
        400: 'Wrong input, or nothing to change',
        403: 'Only the group leader may do this',
        404: 'The group, subject, or level does not exist',
        409: 'The group is archived, or max_size is below the member count',
      },
    },
    closeGroup: {
      summary: 'Close a group',
      ok: 'The changed group',
      errors: {
        403: 'Only the group leader may do this',
        404: 'This group does not exist, or the caller is not a member',
        409: 'This status change is not allowed now',
      },
    },
    archiveGroup: {
      summary: 'Archive a group',
      ok: 'The changed group',
      errors: {
        403: 'Only the group leader may do this',
        404: 'This group does not exist, or the caller is not a member',
        409: 'This status change is not allowed now',
      },
    },
    reopenGroup: {
      summary: 'Open a closed group again',
      ok: 'The changed group',
      errors: {
        403: 'Only the group leader may do this',
        404: 'This group does not exist, or the caller is not a member',
        409: 'This status change is not allowed now',
      },
    },
    },
  },
  // the groups of the caller.
  {
    controller: MyGroupsController,
    tag: 'Groups',
    routes: {
    listMyGroups: {
      summary: 'List the own groups',
      ok: 'A page of groups, with my role',
      query: PaginationQueryDto,
    },
    },
  },
  // members and leadership.
  {
    controller: GroupMembersController,
    tag: 'Members',
    routes: {
    listMembers: {
      summary: 'List the members of a group',
      ok: 'user_id, name, department, academic_year, role, joined_at',
      errors: {
        404: 'This group does not exist, or the caller is not a member',
      },
    },
    leaveGroup: {
      summary: 'Leave a group',
      ok: 'group_id, my_status, new_leader_id, group_archived',
      errors: {
        404: 'This group does not exist, or the caller is not a member',
        409: 'The server was busy, or a second leader was refused',
      },
    },
    removeMember: {
      summary: 'Remove a member',
      ok: 'What changed',
      errors: {
        400: 'The leader cannot remove their own seat',
        403: 'Only the group leader may do this',
        404: 'The group or member does not exist',
        409: 'The group is archived',
      },
    },
    handOver: {
      summary: 'Give the leader role to a member',
      ok: 'What changed',
      body: HandoverLeadershipDto,
      errors: {
        400: 'This person is already the leader',
        403: 'Only the group leader may do this',
        404: 'The group or member does not exist',
        409: 'The group is archived',
      },
    },
    },
  },
  // asking to join, and answering.
  {
    controller: JoinRequestsController,
    tag: 'Join requests',
    routes: {
    listQuestions: {
      summary: 'Read the join questions of a group',
      ok: 'id and question, in order',
      errors: {
        403: 'Only the group leader may do this when already a member',
        404: 'This group does not exist or takes no requests',
        409: 'The group is full, or a request is already waiting',
      },
    },
    sendRequest: {
      summary: 'Ask to join a group',
      ok: 'The new request',
      body: SendJoinRequestDto,
      items: { answers: NewAnswerDto },
      errors: {
        400: 'Not every question has an answer',
        404: 'This group does not exist or takes no requests',
        409: 'Already a member, group full, a request is already waiting, or the questions changed',
      },
    },
    updateAnswers: {
      summary: 'Change the answers of a waiting request',
      ok: 'The changed request',
      body: UpdateAnswersDto,
      items: { answers: EditedAnswerDto },
      errors: {
        400: 'An answer is not part of this request',
        404: 'This join request does not exist',
        409: 'This request has already been answered',
      },
    },
    listGroupRequests: {
      summary: 'List the waiting requests of a group',
      ok: 'A page of requests, without emails',
      query: PaginationQueryDto,
      errors: {
        403: 'Only the group leader may do this',
        404: 'This group does not exist, or the caller is not a member',
      },
    },
    listMyRequests: {
      summary: 'List the own requests',
      ok: 'A page of requests',
      query: PaginationQueryDto,
    },
    approveRequest: {
      summary: 'Approve a request',
      ok: 'The changed request',
      errors: {
        403: 'Only the group leader may do this',
        404: 'This join request does not exist',
        409: 'Already answered, the group is not open, or the group is full',
      },
    },
    rejectRequest: {
      summary: 'Reject a request with a reason',
      ok: 'The changed request',
      body: RejectJoinRequestDto,
      errors: {
        403: 'Only the group leader may do this',
        404: 'This join request does not exist',
        409: 'This request has already been answered',
      },
    },
    cancelRequest: {
      summary: 'Take back an own request',
      ok: 'The changed request',
      errors: {
        404: 'This join request does not exist',
        409: 'This request has already been answered',
      },
    },
    },
  },
  // study sessions and attendance.
  {
    controller: SessionsController,
    tag: 'Sessions',
    routes: {
    createSession: {
      summary: 'Plan a study session',
      ok: 'The new session',
      body: CreateSessionDto,
      errors: {
        400: 'Wrong input, wrong time, or the location or link does not fit the mode',
        403: 'Only the group leader may do this',
        404: 'This group does not exist, or the caller is not a member',
        409: 'The group is closed or archived',
      },
    },
    listGroupSessions: {
      summary: 'List the sessions of a group',
      ok: 'A page of sessions',
      query: ListGroupSessionsDto,
      errors: {
        404: 'This group does not exist, or the caller is not a member',
      },
    },
    listMyUpcomingSessions: {
      summary: 'List the own coming sessions',
      ok: 'A page of sessions',
      query: PaginationQueryDto,
    },
    getSession: {
      summary: 'Read one session',
      ok: 'The session',
      errors: {
        404: 'This session does not exist, or the caller is not a member',
      },
    },
    updateSession: {
      summary: 'Change a session',
      ok: 'The changed session',
      body: UpdateSessionDto,
      errors: {
        403: 'Only the group leader may do this',
        404: 'This session does not exist, or the caller is not a member',
        400: 'Wrong input, or nothing to change',
        409: 'The session has ended, or the group is closed or archived',
      },
    },
    cancelSession: {
      summary: 'Cancel a session',
      ok: 'The changed session',
      body: CancelSessionDto,
      errors: {
        403: 'Only the group leader may do this',
        404: 'This session does not exist, or the caller is not a member',
        409: 'The session cannot be cancelled now',
      },
    },
    completeSession: {
      summary: 'Mark a session as completed',
      ok: 'The changed session',
      errors: {
        403: 'Only the group leader may do this',
        404: 'This session does not exist, or the caller is not a member',
        409: 'The session has not started, or cannot be completed now',
      },
    },
    attend: {
      summary: 'Say "I will attend"',
      ok: 'The changed session',
      errors: {
        404: 'This session does not exist, or the caller is not a member',
        409: 'Replies are closed for this session',
      },
    },
    unattend: {
      summary: 'Take back "I will attend"',
      ok: 'The changed session',
      errors: {
        404: 'This session does not exist, or the caller is not a member',
        409: 'Replies are closed for this session',
      },
    },
    markAttendance: {
      summary: 'Record who came',
      ok: 'The changed session',
      body: MarkAttendanceDto,
      items: { records: AttendanceRecordDto },
      errors: {
        403: 'Only the group leader may do this',
        404: 'This session does not exist, or the caller is not a member',
        400: 'A person is listed twice or cannot be marked',
        409: 'The session is not completed, or the group is archived',
      },
    },
    },
  },
  // posts inside a group.
  {
    controller: PostsController,
    tag: 'Posts',
    routes: {
    createPost: {
      summary: 'Write a post',
      ok: 'The new post',
      body: CreatePostDto,
      errors: {
        403: 'Only the leader may post in this group',
        404: 'This group does not exist, or the caller is not a member',
        409: 'The group is archived',
      },
    },
    listPosts: {
      summary: 'List the posts of a group',
      ok: 'A page of posts',
      query: PaginationQueryDto,
      errors: {
        404: 'This group does not exist, or the caller is not a member',
      },
    },
    getPost: {
      summary: 'Read one post',
      ok: 'The post',
      errors: {
        404: 'This post does not exist',
      },
    },
    updatePost: {
      summary: 'Change a post',
      ok: 'The changed post',
      body: UpdatePostDto,
      errors: {
        400: 'Wrong input, or nothing to change',
        403: 'Only the writer may change this post',
        404: 'This post does not exist',
        409: 'The group is archived',
      },
    },
    deletePost: {
      summary: 'Delete a post',
      ok: 'id and deleted',
      errors: {
        403: 'Only the writer or the leader may delete',
        404: 'This post does not exist',
        409: 'The group is archived',
      },
    },
    pinPost: {
      summary: 'Pin a post',
      ok: 'The changed post',
      errors: {
        403: 'Only the group leader may do this',
        404: 'This post does not exist',
        409: 'Too many pinned posts, or the group is archived',
      },
    },
    unpinPost: {
      summary: 'Remove the pin of a post',
      ok: 'The changed post',
      errors: {
        403: 'Only the group leader may do this',
        404: 'This post does not exist',
        409: 'The group is archived',
      },
    },
    },
  },
  // group files.
  {
    controller: FilesController,
    tag: 'Files',
    routes: {
    uploadFile: {
      summary: 'Share a file in a group',
      ok: 'The new file',
      body: UploadFileDto,
      upload: true,
      errors: {
        400: 'No file, or the file type or content is not allowed',
        404: 'This group does not exist, or the caller is not a member',
        409: 'The group is archived, or the same file is already there',
      },
    },
    listFiles: {
      summary: 'List the files of a group',
      ok: 'A page of files',
      query: PaginationQueryDto,
      errors: {
        404: 'This group does not exist, or the caller is not a member',
      },
    },
    downloadFile: {
      summary: 'Download a file',
      ok: 'The file as an attachment',
      errors: {
        404: 'This file does not exist',
      },
    },
    deleteFile: {
      summary: 'Delete a file',
      ok: 'id and deleted',
      errors: {
        403: 'Only the uploader or the leader may delete',
        404: 'This file does not exist',
        409: 'The group is archived',
      },
    },
    },
  },
  // chat history and deleting. sending uses socket events.
  {
    controller: MessagesController,
    tag: 'Chat',
    routes: {
    listMessages: {
      summary: 'Read the chat history of a group',
      ok: 'Messages and next_cursor',
      query: CursorQueryDto,
      errors: {
        404: 'This group does not exist, or the caller is not a member',
      },
    },
    deleteMessage: {
      summary: 'Delete a message',
      ok: 'id and deleted',
      errors: {
        403: 'Only the writer or the leader may delete',
        404: 'This message does not exist',
        409: 'The group is archived',
      },
    },
    },
  },
  // the chat list and its tools.
  {
    controller: InboxController,
    tag: 'Inbox',
    routes: {
    listInbox: {
      summary: 'List the own chats',
      ok: 'A page of chats with last_message and unread_count',
      query: InboxQueryDto,
    },
    countUnread: {
      summary: 'Count all unread messages',
      ok: 'unread_count',
    },
    markRead: {
      summary: 'Mark a chat as read',
      ok: 'group_id and unread_count',
      errors: {
        404: 'This group does not exist, or the caller is not a member',
      },
    },
    markUnread: {
      summary: 'Mark a chat as unread',
      ok: 'group_id and unread_count',
      errors: {
        404: 'This group does not exist, or the caller is not a member',
        409: 'There is no message to mark',
      },
    },
    pin: {
      summary: 'Pin a chat',
      ok: 'The pin state',
      errors: {
        404: 'This group does not exist, or the caller is not a member',
        409: 'Only 3 chats can be pinned',
      },
    },
    unpin: {
      summary: 'Remove the pin of a chat',
      ok: 'The pin state',
      errors: {
        404: 'This group does not exist, or the caller is not a member',
      },
    },
    getMuted: {
      summary: 'Read whether a chat is muted',
      ok: 'The mute state',
      errors: {
        404: 'This group does not exist, or the caller is not a member',
      },
    },
    mute: {
      summary: 'Mute a chat',
      ok: 'The mute state',
      errors: {
        404: 'This group does not exist, or the caller is not a member',
      },
    },
    unmute: {
      summary: 'Remove the mute of a chat',
      ok: 'The mute state',
      errors: {
        404: 'This group does not exist, or the caller is not a member',
      },
    },
    },
  },
  // the bell list.
  {
    controller: NotificationsController,
    tag: 'Notifications',
    routes: {
    listMine: {
      summary: 'List the own notifications',
      ok: 'A page of notifications',
      query: ListNotificationsDto,
    },
    countUnread: {
      summary: 'Count unread notifications',
      ok: 'unread_count',
    },
    markRead: {
      summary: 'Mark one as read',
      ok: 'The notification',
      errors: {
        404: 'This notification does not exist',
      },
    },
    markUnread: {
      summary: 'Mark one as unread',
      ok: 'The notification',
      errors: {
        404: 'This notification does not exist',
      },
    },
    remove: {
      summary: 'Delete one notification',
      ok: 'id',
      errors: {
        404: 'This notification does not exist',
      },
    },
    markAllRead: {
      summary: 'Mark all as read',
      ok: 'updated_count',
    },
    },
  },
  // reviews of completed sessions.
  {
    controller: ReviewsController,
    tag: 'Reviews',
    routes: {
    create: {
      summary: 'Review a completed session',
      ok: 'The new review',
      body: CreateReviewDto,
      errors: {
        403: 'The leader, the session maker, a late joiner, or an absent member cannot review',
        404: 'This session does not exist',
        409: 'Not completed, already reviewed, or the group is archived',
      },
    },
    list: {
      summary: 'Read the reviews of a session',
      ok: 'The leader gets the average and comments. A member gets only their own review',
      errors: {
        404: 'This session does not exist',
      },
    },
    update: {
      summary: 'Change an own review',
      ok: 'The changed review',
      body: UpdateReviewDto,
      errors: {
        400: 'Wrong input, or nothing to change',
        404: 'This review does not exist',
        409: 'The group is archived',
      },
    },
    },
  },
  // reporting a problem.
  {
    controller: ReportsController,
    tag: 'Reports',
    routes: {
    create: {
      summary: 'Report a person, group, message, post, or file',
      ok: 'The new report',
      body: CreateReportDto,
      errors: {
        400: 'Wrong input, or the caller reports their own thing',
        404: 'What is reported does not exist',
        409: 'Already reported and not answered yet',
      },
    },
    },
  },
  // messages to the team.
  {
    controller: ContactController,
    tag: 'Contact',
    routes: {
    sendFromVisitor: {
      summary: 'Send a message without a login',
      ok: 'data is null',
      body: SendContactDto,
      errors: {
        503: 'The email could not be sent',
      },
    },
    sendFromMember: {
      summary: 'Send a message as a student',
      ok: 'data is null. Name and email come from the login',
      body: SendMemberContactDto,
      errors: {
        503: 'The email could not be sent',
      },
    },
    },
  },
  // dashboard, users, and groups.
  {
    controller: AdminController,
    tag: 'Admin',
    routes: {
    getDashboard: {
      summary: 'Read the four dashboard numbers',
      ok: 'total_users, active_groups, sessions_this_week (UTC week), open_reports',
    },
    getTrends: {
      summary: 'Read the dashboard graphs',
      ok: 'range, bucket, totals, points, group_status, top_subjects (UTC days)',
      query: DashboardTrendsDto,
    },
    listUsers: {
      summary: 'List accounts',
      ok: 'A page of accounts, with emails',
      query: ListUsersDto,
    },
    getStudent: {
      summary: 'Read one student',
      ok: 'Details, subjects, stats, and attendance_by_month. No email',
      errors: {
        404: 'This profile does not exist',
      },
    },
    listStudentGroups: {
      summary: 'List the groups of a student',
      ok: 'A page of groups',
      query: PaginationQueryDto,
      errors: {
        404: 'This profile does not exist',
      },
    },
    listGroups: {
      summary: 'List all groups',
      ok: 'A page of groups',
      query: ListGroupsDto,
    },
    listJoinQuestions: {
      summary: 'Read the join questions of a group',
      ok: 'id and question',
      errors: {
        404: 'This group does not exist',
      },
    },
    },
  },
  // subjects and levels.
  {
    controller: AdminLookupsController,
    tag: 'Admin',
    routes: {
    listSubjects: {
      summary: 'List all subjects, hidden ones too',
      ok: 'A page of subjects',
      query: ListSubjectsDto,
    },
    createSubject: {
      summary: 'Add a subject',
      ok: 'The new subject',
      body: CreateSubjectDto,
      errors: {
        409: 'The name or course code is already used',
      },
    },
    updateSubject: {
      summary: 'Change, hide, or show a subject',
      ok: 'The changed subject',
      body: UpdateSubjectDto,
      errors: {
        400: 'Wrong input, or nothing to change',
        404: 'This subject does not exist',
        409: 'The name or course code is already used',
      },
    },
    listLevels: {
      summary: 'List all levels, hidden ones too',
      ok: 'A page of levels',
      query: PaginationQueryDto,
    },
    createLevel: {
      summary: 'Add a level',
      ok: 'The new level',
      body: CreateLevelDto,
      errors: {
        409: 'The name is already used',
      },
    },
    updateLevel: {
      summary: 'Change, hide, or show a level',
      ok: 'The changed level',
      body: UpdateLevelDto,
      errors: {
        400: 'Wrong input, or nothing to change',
        404: 'This level does not exist',
        409: 'The name is already used',
      },
    },
    },
  },
  // reports and admin actions.
  {
    controller: AdminModerationController,
    tag: 'Moderation',
    routes: {
    listReports: {
      summary: 'List reports',
      ok: 'A page of reports',
      query: ListReportsDto,
    },
    getReport: {
      summary: 'Read one report',
      ok: 'The report, the reporter, and the reported item',
      errors: {
        404: 'This report does not exist',
      },
    },
    resolve: {
      summary: 'Resolve a report with an action',
      ok: 'id, status, action, closed_report_ids',
      body: ResolveReportDto,
      errors: {
        400: 'The action does not fit this kind of report',
        403: 'An admin account is protected',
        404: 'This report does not exist',
        409: 'This report is already closed',
      },
    },
    dismiss: {
      summary: 'Dismiss a report',
      ok: 'id and status',
      body: DismissReportDto,
      errors: {
        404: 'This report does not exist',
        409: 'This report is already closed',
      },
    },
    suspend: {
      summary: 'Suspend an account',
      ok: 'id and status',
      body: ModerationReasonDto,
      errors: {
        403: 'An admin account is protected',
        404: 'This profile does not exist',
        409: 'This account is already suspended',
      },
    },
    unsuspend: {
      summary: 'Restore a suspended account',
      ok: 'id and status',
      errors: {
        403: 'An admin account is protected',
        404: 'This profile does not exist',
        409: 'Not suspended, or one of the groups of this person is full',
      },
    },
    deleteUser: {
      summary: 'Delete an account. This cannot be undone',
      ok: 'id and deleted',
      body: ModerationReasonDto,
      errors: {
        403: 'An admin account is protected',
        404: 'This profile does not exist',
      },
    },
    removeGroup: {
      summary: 'Take a group down',
      ok: 'id and status',
      body: ModerationReasonDto,
      errors: {
        404: 'This group does not exist',
        409: 'This group is already removed',
      },
    },
    restoreGroup: {
      summary: 'Bring a removed group back',
      ok: 'id and status',
      errors: {
        404: 'This group does not exist',
        409: 'This group is not removed',
      },
    },
    flag: {
      summary: 'Flag a group for watching',
      ok: 'id and is_flagged',
      body: ModerationReasonDto,
      errors: {
        404: 'This group does not exist',
        409: 'This group is already flagged',
      },
    },
    unflag: {
      summary: 'Remove the flag',
      ok: 'id and is_flagged',
      errors: {
        404: 'This group does not exist',
        409: 'This group is not flagged',
      },
    },
    listActions: {
      summary: 'Read the admin activity log',
      ok: 'A page of actions',
      query: ListActionsDto,
    },
    },
  },
  // numbers that show real use.
  {
    controller: AdminImpactController,
    tag: 'Admin',
    routes: {
    getImpact: {
      summary: 'Read the impact numbers',
      ok: 'first_join, reply_rate, repeat_groups, reviews',
    },
    getGroupReviews: {
      summary: 'Read the review numbers of a group',
      ok: 'group_id, average_rating, review_count',
      errors: {
        404: 'This group does not exist',
      },
    },
    },
  },
];
