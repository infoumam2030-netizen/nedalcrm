import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/server/auth";
import { createClient } from "@/server/supabase";

/**
 * Opens a task file through a short-lived signed URL (10 minutes).
 * Both reads use the caller's session, so table RLS and Storage RLS must agree
 * that this user can access the task. Nothing is public.
 */
export async function GET(_req: NextRequest, ctx: RouteContext<"/files/[attachmentId]">) {
  const { attachmentId } = await ctx.params;
  if (!z.uuid().safeParse(attachmentId).success) return new NextResponse("Not found", { status: 404 });
  const user = await getCurrentUser();
  if (!user) return new NextResponse("Unauthorized", { status: 401 });

  const supabase = await createClient();
  const { data: att } = await supabase
    .from("task_attachments").select("kind, storage_path, url, title").eq("id", attachmentId).maybeSingle();
  if (!att) return new NextResponse("Not found", { status: 404 });
  if (att.kind === "link") return NextResponse.redirect(att.url as string, 303);

  const { data, error } = await supabase.storage.from("task-files")
    .createSignedUrl(att.storage_path as string, 600, { download: (att.title as string) ?? true });
  if (error || !data) return new NextResponse("Not found", { status: 404 });
  return NextResponse.redirect(data.signedUrl, 303);
}
