// borrows the one shared api client. it sends the login cookies and renews them when they run out.
import { api } from "@/lib/api";
// borrows the helpers that read the message and the status code of a failed request.
import { getErrorMessage, getErrorStatus } from "@/lib/api-error";
// borrows the shapes of the replies. "import type" loads no running code.
import type { GroupFile, GroupFilesReply } from "@/types/group-file";

// how many files one page shows.
export const FILES_PER_PAGE = 10;

// the biggest allowed file: 10 MB. it must stay the same as the backend limit.
export const MAX_FILE_BYTES = 10 * 1024 * 1024;

// the name endings the backend allows.
const ALLOWED_EXTENSIONS = ["pdf", "png", "jpg", "jpeg", "docx", "pptx", "txt", "zip"];

// the value for the "accept" setting of the file box, for example ".pdf,.png".
// it makes the computer's file window show these types first.
export const ACCEPTED_FILES = ALLOWED_EXTENSIONS.map((extension) => `.${extension}`).join(",");

// sending or receiving 10 MB can take longer than the normal 10 seconds, so files get 2 minutes.
const TRANSFER_TIMEOUT_MS = 120_000;

// the text for a server that broke while handling a request.
const SERVER_PROBLEM = "The server had a problem. Please try again.";

/**
 * gives the name ending in small letters, or an empty text when the name has none.
 */
export function extensionOf(fileName: string): string {
  // finds the last dot in the name.
  const dot = fileName.lastIndexOf(".");
  return dot === -1 ? "" : fileName.slice(dot + 1).toLowerCase();
}

/**
 * checks a chosen file before it is sent. it gives a message for a bad file, or null for a good one.
 * safety: this only saves time for honest people. the server checks the real content again.
 */
export function checkChosenFile(file: File): string | null {
  // a name ending outside the list is refused.
  if (!ALLOWED_EXTENSIONS.includes(extensionOf(file.name))) {
    return "This type is not allowed. Choose a PDF, PNG, JPEG, DOCX, PPTX, TXT, or ZIP file.";
  }
  // a file with no bytes holds nothing to share.
  if (file.size === 0) return "This file is empty.";
  // the size limit.
  if (file.size > MAX_FILE_BYTES) {
    return `This file is too large (${formatSize(file.size)}). The limit is 10 MB.`;
  }
  return null;
}

/**
 * writes a number of bytes in a short form, for example "820 KB" or "2.4 MB".
 */
export function formatSize(bytes: number): string {
  // very small files are shown in bytes.
  if (bytes < 1024) return `${bytes} B`;
  // below 1 MB, whole kilobytes are enough.
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  // one digit after the dot for megabytes.
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * asks for one page of a group's files, newest first.
 */
export async function listGroupFiles(groupId: number, page: number): Promise<GroupFilesReply> {
  const response = await api.get<GroupFilesReply>(`/groups/${groupId}/files`, {
    // axios writes these as "?page=1&limit=10".
    params: { page, limit: FILES_PER_PAGE },
  });
  return response.data;
}

/**
 * sends one file to the group. "onProgress" gets a number from 0 to 100 while the bytes travel.
 */
export async function uploadGroupFile(
  groupId: number,
  file: File,
  onProgress: (percent: number) => void,
): Promise<GroupFile> {
  // "FormData" is the browser's way to send a file. the server expects the name "file".
  const body = new FormData();
  body.append("file", file);

  // no header is set by hand. the browser adds the right "Content-Type" for a file by itself.
  const response = await api.post<{ data: GroupFile }>(`/groups/${groupId}/files`, body, {
    timeout: TRANSFER_TIMEOUT_MS,
    // runs many times while the file is being sent.
    onUploadProgress: (event) => {
      // "progress" is a number from 0 to 1. it is missing when the total size is unknown.
      if (event.progress !== undefined) onProgress(Math.round(event.progress * 100));
    },
  });
  return response.data.data;
}

/**
 * fetches one file and saves it to the computer.
 * going through the api client (not a plain link) lets an old login renew itself,
 * and lets an error show on the page instead of on an empty browser tab.
 */
export async function downloadGroupFile(file: GroupFile): Promise<void> {
  // "blob" means raw bytes, not json.
  const response = await api.get<Blob>(`/files/${file.id}/download`, {
    responseType: "blob",
    timeout: TRANSFER_TIMEOUT_MS,
  });
  // makes a temporary address that points at the bytes in the browser's memory.
  const url = URL.createObjectURL(response.data);
  // builds a hidden link and presses it, which starts the normal "save file" action.
  const link = document.createElement("a");
  link.href = url;
  // safety: "download" makes the browser save the file instead of opening it as a page.
  link.download = file.original_name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  // frees the memory a little later, after the browser has started the save.
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/**
 * deletes one file. only the uploader or the leader is allowed, and the server checks it.
 */
export async function deleteGroupFile(fileId: number): Promise<void> {
  await api.delete(`/files/${fileId}`);
}

/**
 * turns a failed upload into a clear message.
 */
export function uploadErrorMessage(error: unknown): string {
  const status = getErrorStatus(error);
  // 413: the server stopped reading because the file passed the limit.
  if (status === 413) return "This file is too large. The limit is 10 MB.";
  // 429: more than 10 uploads in one minute.
  if (status === 429) return "Too many uploads. Please wait a minute, then try again.";
  if (status !== null && status >= 500) return SERVER_PROBLEM;
  // 400 (wrong type or content) and 409 (archived group) carry a clear text from the server.
  return getErrorMessage(error);
}

/**
 * turns a failed download into a clear message.
 * the reply of a download is raw bytes, so the server's text cannot be read the normal way.
 */
export function downloadErrorMessage(error: unknown): string {
  const status = getErrorStatus(error);
  if (status === 404) return "This file is no longer here.";
  if (status === 429) return "Too many requests. Please wait a minute, then try again.";
  if (status !== null) return "Could not download the file. Please try again.";
  // no status means the server did not answer at all.
  return getErrorMessage(error);
}

/**
 * turns a failed delete into a clear message.
 */
export function deleteErrorMessage(error: unknown): string {
  const status = getErrorStatus(error);
  if (status === 404) return "This file is no longer here.";
  if (status === 429) return "Too many deletes. Please wait a minute, then try again.";
  if (status !== null && status >= 500) return SERVER_PROBLEM;
  // 403 and 409 carry a clear text from the server.
  return getErrorMessage(error);
}
