// borrows the class under test.
import { SupabaseBucket } from './supabase-bucket';

// tests of the online storage client. "fetch" is replaced, so nothing goes online.
describe('SupabaseBucket', () => {
  const bucket = new SupabaseBucket('https://demo.supabase.co/', 'made-up-key', 'uploads');
  // a stand-in for "fetch" that remembers its calls.
  let fetchMock: jest.SpyInstance;

  beforeEach(() => {
    fetchMock = jest.spyOn(globalThis, 'fetch');
  });

  afterEach(() => {
    fetchMock.mockRestore();
  });

  it('uploads to the private bucket with the key', async () => {
    fetchMock.mockResolvedValue(new Response('{}', { status: 200 }));
    await bucket.upload('group-files/abc', Buffer.from('hi'));
    const [address, options] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(address).toBe('https://demo.supabase.co/storage/v1/object/uploads/group-files/abc');
    expect(options.method).toBe('POST');
    expect(options.headers).toMatchObject({ apikey: 'made-up-key', 'x-upsert': 'false' });
  });

  it('gives the bytes, or nothing for a missing file', async () => {
    fetchMock.mockResolvedValueOnce(new Response('hi', { status: 200 }));
    expect((await bucket.download('a'))?.toString()).toBe('hi');
    fetchMock.mockResolvedValueOnce(new Response('{"statusCode":"404"}', { status: 400 }));
    expect(await bucket.download('a')).toBeUndefined();
  });

  it('throws on a refusal, without the key in the message', async () => {
    fetchMock.mockResolvedValue(new Response('{}', { status: 403 }));
    await expect(bucket.remove('a')).rejects.toThrow('online storage: deleting a file failed with status 403.');
  });
});
