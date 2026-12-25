import { randomBytes, timingSafeEqual } from "node:crypto";

export const GITHUB_AUTHORIZE_URL = "https://github.com/login/oauth/authorize";
export const GITHUB_TOKEN_URL = "https://github.com/login/oauth/access_token";
// __Host- makes the browser refuse the cookie unless Secure, Path=/ and host-only.
export const STATE_COOKIE = "__Host-oauth_state";
// The repo is public; public_repo cannot touch the owner's private repos if a token leaks.
export const OAUTH_SCOPE = "public_repo";

export interface OAuthEnv {
  clientId: string;
  clientSecret: string;
  allowedOrigin: string;
}

export type ExchangeResult = { ok: true; token: string } | { ok: false; message: string };

export function readEnv(env: Record<string, string | undefined> = process.env): OAuthEnv {
  const clientId = env.GITHUB_CLIENT_ID;
  const clientSecret = env.GITHUB_CLIENT_SECRET;
  const allowedOrigin = env.ALLOWED_ORIGIN;
  if (!clientId || !clientSecret || !allowedOrigin) {
    throw new Error("Missing GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET or ALLOWED_ORIGIN");
  }
  return { clientId, clientSecret, allowedOrigin: allowedOrigin.replace(/\/+$/, "") };
}

export function newState(): string {
  return randomBytes(32).toString("base64url");
}

export function buildAuthorizeUrl(env: OAuthEnv, state: string): string {
  const url = new URL(GITHUB_AUTHORIZE_URL);
  url.searchParams.set("client_id", env.clientId);
  url.searchParams.set("redirect_uri", `${env.allowedOrigin}/api/callback`);
  url.searchParams.set("scope", OAUTH_SCOPE);
  url.searchParams.set("state", state);
  return url.toString();
}

export function stateCookie(state: string): string {
  return `${STATE_COOKIE}=${state}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=600`;
}

export function clearStateCookie(): string {
  return `${STATE_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;
}

export function readCookie(header: string | null, name: string): string | undefined {
  if (!header) return undefined;
  for (const part of header.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return rest.join("=");
  }
  return undefined;
}

export function checkState(fromQuery: string | null, fromCookie: string | undefined): boolean {
  if (!fromQuery || !fromCookie) return false;
  const a = Buffer.from(fromQuery);
  const b = Buffer.from(fromCookie);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function exchangeCode(
  fetchFn: typeof fetch,
  env: OAuthEnv,
  code: string,
): Promise<ExchangeResult> {
  let response: Response;
  try {
    response = await fetchFn(GITHUB_TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ client_id: env.clientId, client_secret: env.clientSecret, code }),
    });
  } catch {
    return { ok: false, message: "Could not reach GitHub" };
  }
  if (!response.ok) return { ok: false, message: `GitHub returned ${response.status}` };
  let data: { access_token?: string; error?: string; error_description?: string };
  try {
    data = await response.json();
  } catch {
    return { ok: false, message: "GitHub sent an unreadable reply" };
  }
  if (data.access_token) return { ok: true, token: data.access_token };
  return { ok: false, message: data.error_description ?? data.error ?? "GitHub returned no token" };
}

// JSON string literals are valid JS; escaping "<" stops a value from closing the script tag.
function jsString(value: string): string {
  return JSON.stringify(value).replaceAll("<", "\\u003c");
}

export function renderResultPage(allowedOrigin: string, result: ExchangeResult): string {
  const message = result.ok
    ? `authorization:github:success:${JSON.stringify({ token: result.token, provider: "github" })}`
    : `authorization:github:error:${JSON.stringify({ message: result.message })}`;
  return `<!doctype html>
<html lang="en">
<head><meta charset="utf-8" /><title>Authorizing…</title></head>
<body>
<p>Authorizing with GitHub…</p>
<script>
(function () {
  var origin = ${jsString(allowedOrigin)};
  var message = ${jsString(message)};
  if (!window.opener) return;
  window.addEventListener("message", function (e) {
    if (e.origin !== origin || e.data !== "authorizing:github") return;
    window.opener.postMessage(message, origin);
    window.close();
  });
  window.opener.postMessage("authorizing:github", origin);
})();
</script>
</body>
</html>`;
}
