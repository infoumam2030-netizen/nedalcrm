import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

// Paths reachable without a session.
const PUBLIC_PREFIXES = ["/login", "/forgot-password", "/reset-password", "/auth/", "/invite/", "/setup", "/not-configured"];

/**
 * 1) Refreshes the Supabase session cookie on every request.
 * 2) Optimistic redirect to /login when there is no session.
 * This is NOT authorization: pages/actions call requireUser()/requireOwner()
 * and Postgres RLS enforces every row.
 */
export async function proxy(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const path = request.nextUrl.pathname;
  const isPublic = PUBLIC_PREFIXES.some((p) => path === p || path.startsWith(p));

  if (!url || !anon) {
    // Deployment not connected to a database yet: show the setup notice.
    if (path === "/not-configured") return NextResponse.next();
    return NextResponse.redirect(new URL("/not-configured", request.url));
  }

  let response = NextResponse.next({ request });
  const supabase = createServerClient(url, anon, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (toSet, headers) => {
        toSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        toSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(headers ?? {}).forEach(([k, v]) => response.headers.set(k, v));
      },
    },
  });

  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims?.sub);

  if (!signedIn && !isPublic) {
    const login = new URL("/login", request.url);
    if (path !== "/") login.searchParams.set("next", path + request.nextUrl.search);
    return NextResponse.redirect(login);
  }
  return response;
}

export const config = {
  matcher: [
    // Everything except static assets, images, icons and metadata files.
    "/((?!_next/static|_next/image|favicon.ico|icon.png|apple-icon.png|manifest.webmanifest|robots.txt|brand/|icons/).*)",
  ],
};
