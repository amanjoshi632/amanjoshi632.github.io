import {
  checkState,
  clearStateCookie,
  type ExchangeResult,
  exchangeCode,
  readCookie,
  readEnv,
  renderResultPage,
  STATE_COOKIE,
} from "../lib/oauth.ts";

const NO_CACHE = { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" };

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const state = url.searchParams.get("state");
  const cookieState = readCookie(request.headers.get("cookie"), STATE_COOKIE);
  if (!checkState(state, cookieState)) {
    return new Response("Login expired or invalid. Close this window and try again.", {
      status: 400,
      headers: { ...NO_CACHE, "Set-Cookie": clearStateCookie() },
    });
  }
  let env: ReturnType<typeof readEnv>;
  try {
    env = readEnv();
  } catch {
    return new Response("Login is not configured", { status: 500, headers: NO_CACHE });
  }
  const code = url.searchParams.get("code");
  // GitHub sends error= instead of code= when the user clicks Cancel.
  const result: ExchangeResult = code
    ? await exchangeCode(fetch, env, code)
    : {
        ok: false,
        message: url.searchParams.get("error_description") ?? "GitHub login was cancelled",
      };
  return new Response(renderResultPage(env.allowedOrigin, result), {
    status: 200,
    headers: {
      ...NO_CACHE,
      "Content-Type": "text/html; charset=utf-8",
      "Set-Cookie": clearStateCookie(),
    },
  });
}
