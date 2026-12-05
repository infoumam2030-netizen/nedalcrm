import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/server/supabase";

// POST only: logging out must not be triggerable by a link/image (CSRF-safe).
export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (origin && new URL(origin).host !== request.nextUrl.host) {
    return new NextResponse("Forbidden", { status: 403 });
  }
  const supabase = await createClient();
  await supabase.auth.signOut();
  return NextResponse.redirect(new URL("/login", request.url), { status: 303 });
}
