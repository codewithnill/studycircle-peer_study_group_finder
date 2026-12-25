// the shared limits, types and messages of the group files, in one place.

// the biggest allowed file: 10 MB, which is 10,485,760 bytes.
export const MAX_FILE_BYTES = 10 * 1024 * 1024;

// the sizes of the text columns in the group_files table.
export const FILE_TITLE_MAX_LENGTH = 150;
export const FILE_DESCRIPTION_MAX_LENGTH = 500;
export const FILE_NAME_MAX_LENGTH = 255;

// how many uploads and deletes one internet address may make in one minute.
export const UPLOADS_PER_MINUTE = 10;
export const FILE_DELETES_PER_MINUTE = 20;

// each allowed name ending, and the content type that goes with it (fixed values file, B6).
// safety: this is a list of what is allowed. everything that is not listed is refused.
export const ALLOWED_FILE_TYPES: Readonly<Record<string, string>> = {
  pdf: 'application/pdf',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  txt: 'text/plain',
  zip: 'application/zip',
};

// name endings that may not sit inside a zip: other archives (packed boxes of files).
// safety: a box inside a box hides its contents from the check.
export const ZIP_BLOCKED_ARCHIVE_ENDINGS: ReadonlySet<string> = new Set([
  'zip', 'rar', '7z', 'tar', 'gz', 'tgz', 'bz2', 'xz', 'cab', 'iso', 'img',
]);

// name endings that may not sit inside a zip: programs, scripts and office files with macros.
// safety: opening one of these can run code on the computer of the person who downloaded it.
export const ZIP_BLOCKED_PROGRAM_ENDINGS: ReadonlySet<string> = new Set([
  'exe', 'msi', 'com', 'scr', 'pif', 'cpl', 'dll', 'bat', 'cmd', 'ps1', 'sh', 'vbs', 'vbe', 'js', 'jse',
  'wsf', 'wsh', 'hta', 'msc', 'reg', 'lnk', 'jar', 'apk', 'app', 'dmg', 'deb', 'rpm', 'docm', 'xlsm', 'pptm',
]);

// 400: the request had no file.
export const FILE_REQUIRED_MESSAGE = 'Please choose a file to upload';
// 400: the file has no bytes at all.
export const FILE_EMPTY_MESSAGE = 'The file is empty';
// 400: the name ending is not in the allowed list.
export const FILE_TYPE_NOT_ALLOWED_MESSAGE = 'Only PDF, PNG, JPEG, DOCX, PPTX, TXT and ZIP files are allowed';
// 400: the zip list cannot be read from start to end.
export const FILE_ZIP_BROKEN_MESSAGE = 'This ZIP file is damaged or cannot be read';
// 400: a locked zip hides its contents from the server.
export const FILE_ZIP_PASSWORD_MESSAGE = 'ZIP files with a password are not allowed';
// 400: the zip holds another packed file.
export const FILE_ZIP_NESTED_MESSAGE = 'A ZIP file cannot hold another ZIP or archive';
// 400: the zip holds something that can run.
export const FILE_ZIP_PROGRAM_MESSAGE = 'A ZIP file cannot hold programs or scripts';
// 400: the bytes inside do not fit the name ending.
export const FILE_CONTENT_MISMATCH_MESSAGE = 'The file content does not match its name ending';
// 404: the same reply for every hidden case, so a stranger learns nothing.
export const FILE_NOT_FOUND_MESSAGE = 'This file does not exist';
// 403: the person is not the uploader and not the leader.
export const FILE_DELETE_NOT_ALLOWED_MESSAGE = 'Only the uploader or the group leader can delete this file';
// 409: the same bytes are already shared in this group. the name of that file helps to find it.
export function fileDuplicateMessage(existingName: string): string {
  return `This file is already in this group as "${existingName}"`;
}
// 409: an archived group is kept only for history.
export const FILE_GROUP_ARCHIVED_MESSAGE = 'Files cannot be changed in an archived group';