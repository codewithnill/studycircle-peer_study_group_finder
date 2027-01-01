// tests of the automatic token refresh. a pretend server answers, so nothing leaves the computer.

// borrows the type of axios errors and the type of one request, to build pretend replies.
import { AxiosError, type InternalAxiosRequestConfig } from "axios";
// borrows the client under test.
import { api, setSessionEndedListener } from "@/lib/api";

// builds the reply of the pretend server. a status of 400 or more becomes an error, as in real axios.
function answer(config: InternalAxiosRequestConfig, status: number) {
  const response = { data: { data: null }, status, statusText: "", headers: {}, config };
  if (status >= 400) {
    return Promise.reject(new AxiosError("request failed", "ERR_BAD_REQUEST", config, null, response));
  }
  return Promise.resolve(response);
}

// the paths that the pretend server received, in order.
let calls: string[];
// the function that is told when the session has ended.
let sessionEnded: jest.Mock;

// replaces the part of axios that really sends requests. "rule" picks the status for each one.
function useServer(rule: (path: string) => number) {
  api.defaults.adapter = (config) => {
    calls.push(config.url ?? "");
    return answer(config, rule(config.url ?? ""));
  };
}

// counts how often the refresh route was called.
const refreshCount = () => calls.filter((path) => path === "/auth/refresh").length;

beforeEach(() => {
  calls = [];
  sessionEnded = jest.fn();
  setSessionEndedListener(sessionEnded);
});

describe("api settings", () => {
  it("uses the address from the settings and sends cookies", () => {
    expect(api.defaults.baseURL).toBe("http://api.test/api/v1");
    expect(api.defaults.withCredentials).toBe(true);
  });

  // "isolateModules" loads a fresh copy of the file, so the check at its top runs again.
  it("stops at once when the address is missing", () => {
    const saved = process.env.NEXT_PUBLIC_API_URL;
    delete process.env.NEXT_PUBLIC_API_URL;
    jest.isolateModules(() => {
      expect(() => jest.requireActual("@/lib/api")).toThrow("NEXT_PUBLIC_API_URL is missing");
    });
    process.env.NEXT_PUBLIC_API_URL = saved;
  });
});

describe("automatic refresh", () => {
  // the server answers 401 until a refresh has happened.
  const expiredUntilRefresh = (path: string) => (path === "/auth/refresh" || refreshCount() > 0 ? 200 : 401);

  it("refreshes once and repeats the request", async () => {
    useServer(expiredUntilRefresh);

    await expect(api.get("/auth/me")).resolves.toMatchObject({ status: 200 });
    expect(calls).toEqual(["/auth/me", "/auth/refresh", "/auth/me"]);
  });

  // safety: a second refresh with the same old cookie would end every session of the person.
  it("shares one refresh between requests that fail together", async () => {
    useServer(expiredUntilRefresh);

    await Promise.all([api.get("/groups"), api.get("/notifications")]);
    expect(refreshCount()).toBe(1);
  });

  it("reports the end of the session when the refresh answers 401", async () => {
    useServer(() => 401);

    await expect(api.get("/groups")).rejects.toMatchObject({ config: { url: "/groups" } });
    expect(sessionEnded).toHaveBeenCalledTimes(1);
  });

  // a busy server is not a logout.
  it("keeps the person logged in when the refresh answers 429", async () => {
    useServer((path) => (path === "/auth/refresh" ? 429 : 401));

    await expect(api.get("/groups")).rejects.toMatchObject({ response: { status: 429 } });
    expect(sessionEnded).not.toHaveBeenCalled();
  });

  it("never loops when the repeated request fails again", async () => {
    useServer((path) => (path === "/auth/refresh" ? 200 : 401));

    await expect(api.get("/groups")).rejects.toMatchObject({ response: { status: 401 } });
    expect(refreshCount()).toBe(1);
    expect(calls).toHaveLength(3);
  });

  // a 401 on these routes means "wrong password" or has no cure.
  it.each(["/auth/login", "auth/register", "/auth/logout", "/auth/refresh?x=1"])(
    "does not refresh for %s",
    async (path) => {
      useServer(() => 401);

      await expect(api.post(path)).rejects.toMatchObject({ response: { status: 401 } });
      expect(calls).toHaveLength(1);
    },
  );

  it("leaves other errors alone", async () => {
    useServer(() => 404);

    await expect(api.get("/groups/999")).rejects.toMatchObject({ response: { status: 404 } });
    expect(calls).toHaveLength(1);
  });

  // the lock stops two tabs from refreshing at the same moment. the pretend browser has none, so one is added.
  it("runs the refresh inside the browser lock when there is one", async () => {
    const request = jest.fn((_name: string, task: () => Promise<void>) => task());
    Object.defineProperty(navigator, "locks", { value: { request }, configurable: true });
    useServer(expiredUntilRefresh);

    await api.get("/groups");
    expect(request).toHaveBeenCalledWith("studycircle-auth-refresh", expect.any(Function));
    // removes the added lock again.
    Reflect.deleteProperty(navigator, "locks");
  });
});
