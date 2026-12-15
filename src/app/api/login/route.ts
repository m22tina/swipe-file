import { NextResponse, type NextRequest } from "next/server";
import {
  checkPassword,
  clearFailedLogins,
  createSessionToken,
  loginAllowed,
  recordFailedLogin,
  SESSION_COOKIE,
  sessionMaxAge,
} from "@/lib/auth";

function clientId(req: NextRequest) {
  return req.headers.get("x-nf-client-connection-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
}

export async function POST(req: NextRequest) {
  const id = clientId(req);
  if (!loginAllowed(id)) {
    return NextResponse.json({ error: "Too many attempts. Try again in 15 minutes." }, { status: 429 });
  }
  const { password } = (await req.json().catch(() => ({}))) as { password?: string };
  if (!password || !checkPassword(password)) {
    recordFailedLogin(id);
    return NextResponse.json({ error: "That password is not right." }, { status: 401 });
  }
  clearFailedLogins(id);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, createSessionToken(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: sessionMaxAge,
  });
  return res;
}
