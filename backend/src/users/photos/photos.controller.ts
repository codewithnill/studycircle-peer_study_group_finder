// borrows the decorators that connect web addresses to methods.
// "StreamableFile" sends a file as the reply. "UseInterceptors" adds a step that runs around a method.
import {
  Controller,
  Delete,
  Get,
  Header,
  Param,
  Put,
  StreamableFile,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
// borrows the step that reads an uploaded file from the request.
import { FileInterceptor } from '@nestjs/platform-express';
// borrows the decorator that sets a rate limit on one route.
import { Throttle } from '@nestjs/throttler';
// borrows the logged-in user and the decorator that reads it.
import { AuthUser, CurrentUser } from '../../auth/decorators/current-user.decorator';
// borrows the safe id check.
import { ParseIdPipe } from '../../common/pipes/parse-id.pipe';
// borrows the settings, the message and the address builder.
import {
  MAX_PHOTO_BYTES,
  PHOTO_NOT_FOUND_MESSAGE,
  PHOTO_UPLOADS_PER_MINUTE,
  PHOTO_VIEWS_PER_MINUTE,
  PhotoKind,
} from './photo-kinds';
// borrows the photo service.
import { PhotosService } from './photos.service';

// the two rate limits, each over one minute (60,000 milliseconds).
const UPLOAD_LIMIT = { default: { limit: PHOTO_UPLOADS_PER_MINUTE, ttl: 60_000 } };
const VIEW_LIMIT = { default: { limit: PHOTO_VIEWS_PER_MINUTE, ttl: 60_000 } };

// safety: one file of at most 5 MB and no text fields. the file stays in memory until it is cleaned.
const UPLOAD_OPTIONS = { limits: { fileSize: MAX_PHOTO_BYTES, files: 1, fields: 0 } };

// the part of multer's file object that is used here: only the bytes.
interface UploadedPhoto {
  buffer: Buffer;
}

// @Controller('users') puts "users" in front of every address below. every route needs a login.
@Controller('users')
export class PhotosController {
  // nestjs passes in the photo service.
  constructor(private readonly photos: PhotosService) {}

  // uploads or changes the own profile photo. the form-data field is "file".
  // @Put() sets the address. @Throttle() sets the limit. @UseInterceptors() reads the file.
  @Put('me/avatar')
  @Throttle(UPLOAD_LIMIT)
  @UseInterceptors(FileInterceptor('file', UPLOAD_OPTIONS))
  async setAvatar(@CurrentUser() user: AuthUser, @UploadedFile() file?: UploadedPhoto) {
    return { avatarUrl: await this.photos.setPhoto(user.userId, 'avatar', file?.buffer) };
  }

  // the same for the own cover photo.
  @Put('me/cover')
  @Throttle(UPLOAD_LIMIT)
  @UseInterceptors(FileInterceptor('file', UPLOAD_OPTIONS))
  async setCover(@CurrentUser() user: AuthUser, @UploadedFile() file?: UploadedPhoto) {
    return { coverUrl: await this.photos.setPhoto(user.userId, 'cover', file?.buffer) };
  }

  // removes the own profile photo. @Delete() sets the address.
  @Delete('me/avatar')
  async removeAvatar(@CurrentUser() user: AuthUser): Promise<void> {
    await this.photos.removePhoto(user.userId, 'avatar');
  }

  // removes the own cover photo.
  @Delete('me/cover')
  async removeCover(@CurrentUser() user: AuthUser): Promise<void> {
    await this.photos.removePhoto(user.userId, 'cover');
  }

  // shows a person's profile photo. @Get() sets the address. @Header() adds a fixed header.
  // safety: "no-store" stops the browser keeping a copy, so a hidden account's photo does not linger.
  @Get(':id/avatar')
  @Throttle(VIEW_LIMIT)
  @Header('X-Content-Type-Options', 'nosniff')
  @Header('Cache-Control', 'private, no-store')
  getAvatar(@Param('id', new ParseIdPipe(PHOTO_NOT_FOUND_MESSAGE)) id: number) {
    return this.send(id, 'avatar');
  }

  // shows a person's cover photo, with the same rules.
  @Get(':id/cover')
  @Throttle(VIEW_LIMIT)
  @Header('X-Content-Type-Options', 'nosniff')
  @Header('Cache-Control', 'private, no-store')
  getCover(@Param('id', new ParseIdPipe(PHOTO_NOT_FOUND_MESSAGE)) id: number) {
    return this.send(id, 'cover');
  }

  // wraps a saved photo as a picture reply. every saved photo is a jpeg.
  private async send(userId: number, kind: PhotoKind): Promise<StreamableFile> {
    const { stream, size } = await this.photos.openPhoto(userId, kind);
    return new StreamableFile(stream, { type: 'image/jpeg', length: size, disposition: 'inline' });
  }
}
