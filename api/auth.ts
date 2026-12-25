import { buildAuthorizeUrl, newState, readEnv, stateCookie } from "../lib/oauth.ts";

export function GET(request: Request): Response {
  if (new URL(request.url).searchParams.get("provider") !== "github") {
    return new Response("Unsupported provider", { status: 400 });
  }
  let env: ReturnType<typeof readEnv>;
  try {
    env = readEnv();
  } catch {
    return new Response("Login is not configured", { status: 500 });
  }
  const state = newState();
  return new Response(null, {
    status: 302,
    headers: {
      Location: buildAuthorizeUrl(env, state),
      "Set-Cookie": stateCookie(state),
      "Cache-Control": "no-store",
    },
  });
}
