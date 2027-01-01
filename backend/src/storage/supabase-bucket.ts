// this file talks to supabase storage, an online place for files, over https.
// the bucket (the online folder) must be private. only this server holds the key.

// the longest wait for one call, in milliseconds.
const TIMEOUT_MS = 20_000;

// a small client with the three actions the storage service needs. it is a plain class, not a nestjs part.
export class SupabaseBucket {
  // the start of every address, and the headers that prove who is calling.
  private readonly base: string;
  private readonly headers: Record<string, string>;

  // safety: "key" opens every file, so it stays on the server and is never logged or sent to a browser.
  constructor(
    url: string,
    key: string,
    private readonly bucket: string,
  ) {
    // removes slashes at the end, so the address never holds two in a row.
    this.base = `${url.replace(/\/+$/, '')}/storage/v1/object`;
    this.headers = { apikey: key, Authorization: `Bearer ${key}` };
  }

  // saves new bytes. "x-upsert: false" refuses to overwrite a file that already exists.
  async upload(path: string, content: Buffer): Promise<void> {
    const reply = await this.call('POST', path, {
      headers: { ...this.headers, 'Content-Type': 'application/octet-stream', 'x-upsert': 'false' },
      // copies the bytes into the plain array type that "fetch" accepts.
      body: new Uint8Array(content),
    });
    if (!reply.ok) this.fail('saving', reply.status);
  }

  // reads a file. it gives "undefined" when the file does not exist.
  async download(path: string): Promise<Buffer | undefined> {
    const reply = await this.call('GET', path, { headers: this.headers });
    if (reply.ok) return Buffer.from(await reply.arrayBuffer());
    if (await this.isMissing(reply)) return undefined;
    return this.fail('reading', reply.status);
  }

  // deletes a file. a file that is already gone is not an error.
  async remove(path: string): Promise<void> {
    const reply = await this.call('DELETE', path, { headers: this.headers });
    if (!reply.ok && !(await this.isMissing(reply))) this.fail('deleting', reply.status);
  }

  // sends one request to one file.
  private call(method: string, path: string, options: RequestInit): Promise<Response> {
    // "AbortSignal.timeout" gives up when supabase does not answer in time.
    return fetch(`${this.base}/${this.bucket}/${path}`, { ...options, method, signal: AbortSignal.timeout(TIMEOUT_MS) });
  }

  // supabase can say "not found" as status 404, or as status 400 with 404 written inside the reply.
  private async isMissing(reply: Response): Promise<boolean> {
    if (reply.status === 404) return true;
    if (reply.status !== 400) return false;
    const body = (await reply.json().catch(() => null)) as { statusCode?: string; error?: string } | null;
    return body?.statusCode === '404' || body?.error === 'not_found';
  }

  // safety: the message holds the action and the status only, never the key.
  private fail(action: string, status: number): never {
    throw new Error(`online storage: ${action} a file failed with status ${status}.`);
  }
}
