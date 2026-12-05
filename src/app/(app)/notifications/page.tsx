import { Empty, PageHeader } from "@/components/ui/page";
import { formatDateTime } from "@/lib/time/riyadh";
import { requireUser } from "@/server/auth";
import { createClient } from "@/server/supabase";
import { MarkAll, NotifLink } from "./notif-client";

export default async function NotificationsPage() {
  const user = await requireUser();
  const supabase = await createClient();
  const { data } = await supabase.from("notifications").select("id, type, title, body, entity_type, entity_id, read_at, created_at")
    .eq("user_id", user.id).order("created_at", { ascending: false }).limit(100);
  const rows = data ?? [];
  const unread = rows.filter((n) => !n.read_at).length;
  return (
    <>
      <PageHeader title="الإشعارات" hint={unread ? `${unread} غير مقروءة` : "لا جديد"} actions={unread > 0 && <MarkAll />} />
      {rows.length === 0 ? <Empty title="لا توجد إشعارات" /> : (
        <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-ink">
          {rows.map((n) => (
            <li key={n.id}>
              <NotifLink id={n.id} unread={!n.read_at} href={n.entity_type === "task" && n.entity_id ? `/tasks/${n.entity_id}` : "/notifications"}>
                <div className="flex items-start gap-3">
                  <span className={`mt-2 size-2 shrink-0 rounded-full ${n.read_at ? "bg-transparent" : "bg-accent"}`} aria-hidden />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium">{n.title}</p>
                    {n.body && <p className="mt-0.5 line-clamp-2 text-sm text-muted">{n.body}</p>}
                    <p className="mt-1 text-xs text-dim">{formatDateTime(new Date(n.created_at))}</p>
                  </div>
                </div>
              </NotifLink>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
