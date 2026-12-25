import assert from "node:assert/strict";
import { afterEach, beforeEach, mock, test } from "node:test";
import { GET as auth } from "../api/auth.ts";
import { GET as callback } from "../api/callback.ts";
import { STATE_COOKIE } from "../lib/oauth.ts";

const ORIGIN = "https://amanjoshi632.vercel.app";

beforeEach(() => {
  process.env.GITHUB_CLIENT_ID = "cid";
  process.env.GITHUB_CLIENT_SECRET = "secret";
  process.env.ALLOWED_ORIGIN = ORIGIN;
});
afterEach(() => {
  mock.restoreAll();
  delete process.env.GITHUB_CLIENT_ID;
  delete process.env.GITHUB_CLIENT_SECRET;
  delete process.env.ALLOWED_ORIGIN;
});

test("auth rejects other providers", () => {
  assert.equal(auth(new Request(`${ORIGIN}/api/auth?provider=gitlab`)).status, 400);
});

test("auth redirects to GitHub and sets a matching state cookie", () => {
  const res = auth(new Request(`${ORIGIN}/api/auth?provider=github&scope=repo`));
  assert.equal(res.status, 302);
  const location = new URL(res.headers.get("location") ?? "");
  assert.equal(location.searchParams.get("scope"), "public_repo");
  const cookie = res.headers.get("set-cookie") ?? "";
  assert.ok(cookie.startsWith(`${STATE_COOKIE}=${location.searchParams.get("state")};`));
  assert.equal(res.headers.get("cache-control"), "no-store");
});

test("auth answers 500 when env is missing", () => {
  delete process.env.ALLOWED_ORIGIN;
  assert.equal(auth(new Request(`${ORIGIN}/api/auth?provider=github`)).status, 500);
});

const withCookie = (url: string, state: string) =>
  new Request(url, { headers: { cookie: `${STATE_COOKIE}=${state}` } });

test("callback rejects a state that does not match the cookie", async () => {
  const fetchSpy = mock.method(globalThis, "fetch");
  const res = await callback(withCookie(`${ORIGIN}/api/callback?code=c&state=a`, "b"));
  assert.equal(res.status, 400);
  assert.equal(fetchSpy.mock.callCount(), 0);
});

test("callback exchanges the code and returns the result page", async () => {
  mock.method(
    globalThis,
    "fetch",
    async () => new Response(JSON.stringify({ access_token: "gho_1" })),
  );
  const res = await callback(withCookie(`${ORIGIN}/api/callback?code=c&state=s`, "s"));
  assert.equal(res.status, 200);
  assert.match(res.headers.get("content-type") ?? "", /text\/html/);
  assert.equal(res.headers.get("cache-control"), "no-store");
  assert.equal(res.headers.get("referrer-policy"), "no-referrer");
  assert.match(res.headers.get("set-cookie") ?? "", /Max-Age=0/);
  const html = await res.text();
  assert.ok(html.includes("gho_1"));
  assert.ok(html.includes(JSON.stringify(ORIGIN)));
});

test("turns GitHub access_denied into a Decap error", async () => {
  const fetchSpy = mock.method(globalThis, "fetch");
  const res = await callback(
    withCookie(
      `${ORIGIN}/api/callback?error=access_denied&error_description=denied+by+user&state=s`,
      "s",
    ),
  );
  assert.equal(res.status, 200);
  const html = await res.text();
  assert.ok(html.includes("authorization:github:error:"));
  assert.ok(html.includes("denied by user"));
  assert.equal(fetchSpy.mock.callCount(), 0);
});
