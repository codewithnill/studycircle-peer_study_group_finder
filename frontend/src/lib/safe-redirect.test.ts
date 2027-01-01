// tests of the open redirect guard. it decides where a person goes after a login.

// borrows the functions under test.
import { addNextParam, currentPathForNext, getAfterAuthPath, readSafeNext } from "@/lib/safe-redirect";

describe("readSafeNext", () => {
  // "it.each" runs the same test once for every row.
  it.each([
    ["/groups", "/groups"],
    ["/groups?q=graph&page=2", "/groups?q=graph&page=2"],
    // the "#" part is dropped.
    ["/groups/5#posts", "/groups/5"],
  ])("keeps a path of this site: %s", (value, expected) => {
    expect(readSafeNext(value)).toBe(expected);
  });

  // safety: every one of these could send a person to another site, or into a loop.
  it.each([
    "https://evil.com",
    "//evil.com",
    "/\\evil.com",
    "/\t/evil.com",
    "/\n/evil.com",
    "/..//evil.com",
    "javascript:alert(1)",
    "groups",
    "/login",
    "/register/",
    "",
    `/${"a".repeat(2048)}`,
  ])("refuses %j", (value) => {
    expect(readSafeNext(value)).toBeNull();
  });

  it("gives null when nothing is given", () => {
    expect(readSafeNext(null)).toBeNull();
    expect(readSafeNext(undefined)).toBeNull();
  });
});

describe("getAfterAuthPath", () => {
  it("opens the home page of the role when there is no safe page", () => {
    expect(getAfterAuthPath(null, "student")).toBe("/dashboard");
    expect(getAfterAuthPath("//evil.com", "admin")).toBe("/admin");
  });

  it("goes back to a page that fits the role", () => {
    expect(getAfterAuthPath("/groups/5", "student")).toBe("/groups/5");
    expect(getAfterAuthPath("/admin/users", "admin")).toBe("/admin/users");
  });

  // a saved page can belong to the account that used the computer before.
  it("ignores a page of the other role", () => {
    expect(getAfterAuthPath("/admin/users", "student")).toBe("/dashboard");
    expect(getAfterAuthPath("/groups", "admin")).toBe("/admin");
  });
});

describe("addNextParam", () => {
  it("adds the page and keeps the old values", () => {
    expect(addNextParam("/login?registered=1", "/groups")).toBe("/login?registered=1&next=%2Fgroups");
    expect(addNextParam("/login", "/groups")).toBe("/login?next=%2Fgroups");
  });

  it("leaves the address alone when the page is not safe", () => {
    expect(addNextParam("/login", "https://evil.com")).toBe("/login");
  });
});

describe("currentPathForNext", () => {
  it("gives the path and the question part of the open page", () => {
    // changes the address of the pretend browser without loading anything.
    window.history.pushState({}, "", "/groups?q=math");
    expect(currentPathForNext()).toBe("/groups?q=math");
  });
});
