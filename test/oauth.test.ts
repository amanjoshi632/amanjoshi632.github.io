import assert from "node:assert/strict";
import { test } from "node:test";
import vm from "node:vm";
import {
  buildAuthorizeUrl,
  checkState,
  clearStateCookie,
  exchangeCode,
  newState,
  type OAuthEnv,
  readCookie,
  readEnv,
  renderResultPage,
  STATE_COOKIE,
  stateCookie,
} from "../lib/oauth.ts";

const ORIGIN = "https://amanjoshi632.vercel.app";
const env: OAuthEnv = { clientId: "cid", clientSecret: "secret", allowedOrigin: ORIGIN };

test("readEnv needs all three values and trims the origin", () => {
  assert.throws(
    () => readEnv({ GITHUB_CLIENT_ID: "a", GITHUB_CLIENT_SECRET: "b" }),
    /ALLOWED_ORIGIN/,
  );
  const e = readEnv({
    GITHUB_CLIENT_ID: "a",
    GITHUB_CLIENT_SECRET: "b",
    ALLOWED_ORIGIN: `${ORIGIN}/`,
  });
  assert.equal(e.allowedOrigin, ORIGIN);
});

test("states are long and unique", () => {
  const a = newState();
  assert.ok(a.length >= 43);
  assert.notEqual(a, newState());
});

test("authorize URL is fixed to public_repo and our callback", () => {
  const url = new URL(buildAuthorizeUrl(env, "s1"));
  assert.equal(url.origin + url.pathname, "https://github.com/login/oauth/authorize");
  assert.equal(url.searchParams.get("client_id"), "cid");
  assert.equal(url.searchParams.get("scope"), "public_repo");
  assert.equal(url.searchParams.get("redirect_uri"), `${ORIGIN}/api/callback`);
  assert.equal(url.searchParams.get("state"), "s1");
});

test("state cookie is host-only, HttpOnly, Secure, Lax, short-lived", () => {
  assert.equal(
    stateCookie("s1"),
    `${STATE_COOKIE}=s1; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=600`,
  );
  assert.match(clearStateCookie(), /Max-Age=0/);
});

test("readCookie finds the named cookie", () => {
  assert.equal(readCookie(`a=1; ${STATE_COOKIE}=xyz; b=2`, STATE_COOKIE), "xyz");
  assert.equal(readCookie("a=1", STATE_COOKIE), undefined);
  assert.equal(readCookie(null, STATE_COOKIE), undefined);
});

test("checkState rejects missing or different values", () => {
  assert.equal(checkState("abc", "abc"), true);
  assert.equal(checkState("abc", "abd"), false);
  assert.equal(checkState("abc", "abcd"), false);
  assert.equal(checkState(null, "abc"), false);
  assert.equal(checkState("abc", undefined), false);
});

const fakeFetch = (body: unknown, status = 200): typeof fetch =>
  (async () => new Response(JSON.stringify(body), { status })) as typeof fetch;

test("exchangeCode returns the token", async () => {
  assert.deepEqual(await exchangeCode(fakeFetch({ access_token: "gho_1" }), env, "c"), {
    ok: true,
    token: "gho_1",
  });
});

test("exchangeCode reports GitHub errors", async () => {
  const r = await exchangeCode(
    fakeFetch({
      error: "bad_verification_code",
      error_description: "The code passed is incorrect or expired.",
    }),
    env,
    "c",
  );
  assert.deepEqual(r, { ok: false, message: "The code passed is incorrect or expired." });
});

test("exchangeCode reports HTTP and network failures", async () => {
  assert.deepEqual(await exchangeCode(fakeFetch({}, 502), env, "c"), {
    ok: false,
    message: "GitHub returned 502",
  });
  const broken = (async () => {
    throw new TypeError("fetch failed");
  }) as typeof fetch;
  assert.deepEqual(await exchangeCode(broken, env, "c"), {
    ok: false,
    message: "Could not reach GitHub",
  });
});

// Runs the page's inline script against a fake window to watch what it posts, and where.
function runPage(html: string) {
  const script = html.match(/<script>([\s\S]*?)<\/script>/)?.[1] ?? "";
  const posted: Array<{ message: string; target: string }> = [];
  const listeners: Array<(e: { origin: string; data: string }) => void> = [];
  let closed = false;
  const window = {
    opener: { postMessage: (message: string, target: string) => posted.push({ message, target }) },
    addEventListener: (_type: string, fn: (e: { origin: string; data: string }) => void) =>
      listeners.push(fn),
    close: () => {
      closed = true;
    },
  };
  vm.runInNewContext(script, { window });
  const deliver = (origin: string, data: string) => {
    for (const fn of listeners) fn({ origin, data });
  };
  return { posted, deliver, isClosed: () => closed };
}

test("result page handshakes, then posts the token only to our origin", () => {
  const page = runPage(renderResultPage(ORIGIN, { ok: true, token: "gho_1" }));
  assert.deepEqual(page.posted, [{ message: "authorizing:github", target: ORIGIN }]);
  page.deliver(ORIGIN, "authorizing:github");
  assert.equal(page.posted.length, 2);
  assert.equal(page.posted[1].target, ORIGIN);
  assert.equal(
    page.posted[1].message,
    'authorization:github:success:{"token":"gho_1","provider":"github"}',
  );
  assert.equal(page.isClosed(), true);
});

test("ignores handshakes from other origins", () => {
  const page = runPage(renderResultPage(ORIGIN, { ok: true, token: "gho_1" }));
  page.deliver("https://evil.example", "authorizing:github");
  page.deliver("https://amanjoshi632-git-main-x.vercel.app", "authorizing:github");
  assert.equal(page.posted.length, 1);
  assert.equal(page.isClosed(), false);
});

test("error results use Decap's error message format", () => {
  const page = runPage(renderResultPage(ORIGIN, { ok: false, message: "denied" }));
  page.deliver(ORIGIN, "authorizing:github");
  assert.equal(page.posted[1].message, 'authorization:github:error:{"message":"denied"}');
});

test("a token containing </script> cannot break out of the script tag", () => {
  const html = renderResultPage(ORIGIN, { ok: true, token: "</script><script>alert(1)</script>" });
  assert.equal(html.split("</script>").length - 1, 1);
});

test("no window.opener means no crash", () => {
  const html = renderResultPage(ORIGIN, { ok: true, token: "gho_1" });
  const script = html.match(/<script>([\s\S]*?)<\/script>/)?.[1] ?? "";
  assert.doesNotThrow(() =>
    vm.runInNewContext(script, { window: { opener: null, addEventListener() {}, close() {} } }),
  );
});
