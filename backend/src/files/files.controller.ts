// borrows the decorators that connect web addresses to methods.
// "StreamableFile" sends a file as the reply. "UseInterceptors" adds a step that runs around a method.
import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  Param,
  Post,
  Query,
  StreamableFile,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
// borrows the step that reads an uploaded file from the request. it uses the "multer" library.
import { FileInterceptor } from '@nestjs/platform-express';
// borrows the decorator that sets a rate limit on one route.
import { Throttle } from '@nestjs/throttler';
// borrows the logged-in user and the decorator that reads it.
import { AuthUser, CurrentUser } from '../auth/decorators/current-user.decorator';
// borrows the page query shape and the safe id check.
import { PaginationQueryDto } from '../common/pagination/pagination-query.dto';
import { ParseIdPipe } from '../common/pipes/parse-id.pipe';
// borrows the shared "group not found" message.
import { GROUP_NOT_FOUND_MESSAGE } from '../groups/groups.constants';
// borrows the upload fields, the name header builder, the limits and the service.
import { UploadFileDto } from './dto/upload-file.dto';
import { attachmentHeader } from './file-name';
import { FILE_DELETES_PER_MINUTE, FILE_NOT_FOUND_MESSAGE, MAX_FILE_BYTES, UPLOADS_PER_MINUTE } from './files.constants';
import { FilesService } from './files.service';
import type { IncomingFile } from './files.service';

// one minute, written in milliseconds.
const ONE_MINUTE_MS = 60_000;

// the rules for reading the upload. with no storage setting, multer keeps the file in memory.
const UPLOAD_OPTIONS = {
  // safety: multer stops reading as soon as the file passes 10 MB.
  // only one file and a few short text fields are accepted.
  limits: { fileSize: MAX_FILE_BYTES, files: 1, fields: 5, fieldSize: 10_000 },
  // reads file names as utf-8, so bangla names stay correct.
  defParamCharset: 'utf8',
};

// @Controller() marks the class that receives requests. every route here needs a login.
@Controller()
export class FilesController {
  // nestjs passes in the files service.
  constructor(private readonly files: FilesService) {}

  // uploads one file. the request is "form-data" with "file", and optional "title" and "description".
  // @Post() sets the address. @Throttle() sets the rate limit. @UseInterceptors() reads the file.
  @Post('groups/:id/files')
  @Throttle({ default: { limit: UPLOADS_PER_MINUTE, ttl: ONE_MINUTE_MS } })
  @UseInterceptors(FileInterceptor('file', UPLOAD_OPTIONS))
  uploadFile(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseIdPipe(GROUP_NOT_FOUND_MESSAGE)) groupId: number,
    @Body() dto: UploadFileDto,
    // @UploadedFile() hands over the file that the step above has read.
    @UploadedFile() file?: IncomingFile,
  ) {
    return this.files.uploadFile(groupId, user.userId, dto, file);
  }

  // lists the files of a group, one page at a time. @Get() sets the address.
  @Get('groups/:id/files')
  listFiles(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseIdPipe(GROUP_NOT_FOUND_MESSAGE)) groupId: number,
    @Query() query: PaginationQueryDto,
  ) {
    return this.files.listFiles(groupId, user.userId, query);
  }

  // sends one file as a download. @Header() adds a fixed header to the reply.
  // safety: "nosniff" stops the browser from guessing another type. "no-store" stops it keeping a copy.
  @Get('files/:id/download')
  @Header('X-Content-Type-Options', 'nosniff')
  @Header('Cache-Control', 'private, no-store')
  async downloadFile(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseIdPipe(FILE_NOT_FOUND_MESSAGE)) fileId: number,
  ): Promise<StreamableFile> {
    const file = await this.files.getDownload(fileId, user.userId);
    // the reply is the file itself, not json.
    return new StreamableFile(file.stream, {
      type: file.mimeType,
      length: file.size,
      disposition: attachmentHeader(file.fileName),
    });
  }

  // soft deletes one file. @Delete() sets the address.
  @Delete('files/:id')
  @Throttle({ default: { limit: FILE_DELETES_PER_MINUTE, ttl: ONE_MINUTE_MS } })
  deleteFile(@CurrentUser() user: AuthUser, @Param('id', new ParseIdPipe(FILE_NOT_FOUND_MESSAGE)) fileId: number) {
    return this.files.deleteFile(fileId, user.userId);
  }
}