import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/auth";

// /api/import checks its own key instead of a session.
const PUBLIC_PATHS = ["/login", "/setup", "/api/login", "/api/import"];

/** Every page and API route needs a valid session, apart from login and setup. */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(p + "/"))) return NextResponse.next();

  if (!process.env.APP_PASSWORD) {
    return pathname.startsWith("/api/")
      ? NextResponse.json({ error: "The app password is not set yet" }, { status: 503 })
      : NextResponse.redirect(new URL("/setup", request.url));
  }

  if (verifySessionToken(request.cookies.get(SESSION_COOKIE)?.value)) return NextResponse.next();

  if (pathname.startsWith("/api/")) return NextResponse.json({ error: "Please sign in" }, { status: 401 });
  const login = new URL("/login", request.url);
  if (pathname !== "/") login.searchParams.set("next", pathname + search);
  return NextResponse.redirect(login);
}

export const config = {
  // Skip Next.js internals, Netlify's own function URLs (the collector checks
  // its own key) and static files.
  matcher: ["/((?!_next/static|_next/image|\\.netlify/|favicon.ico|.*\\.(?:svg|png|jpg|ico|webp)$).*)"],
};
