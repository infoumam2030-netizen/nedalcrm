import { NextResponse, type NextRequest } from "next/server";

// Phase 00: hard-block design mockups in production with a real 404 status.
// Phase 01 extends this with an *optimistic* session check (redirect to /login);
// real authorization stays in server code + Postgres RLS, never only here.
export function proxy(request: NextRequest) {
  if (
    request.nextUrl.pathname.startsWith("/mockups") &&
    process.env.NODE_ENV === "production" &&
    process.env.ENABLE_MOCKUPS !== "1"
  ) {
    return new NextResponse("Not Found", { status: 404, headers: { "X-Robots-Tag": "noindex" } });
  }
  return NextResponse.next();
}

export const config = { matcher: ["/mockups/:path*", "/mockups"] };
