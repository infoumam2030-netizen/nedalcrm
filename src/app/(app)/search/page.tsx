import Link from "next/link";
import { TaskList } from "@/components/tasks/task-list";
import { Empty, PageHeader } from "@/components/ui/page";
import { requireUser } from "@/server/auth";
import { likePattern, listTasks } from "@/server/data";
import { requestNow } from "@/server/now";
import { createClient } from "@/server/supabase";

export default async function SearchPage({ searchParams }: PageProps<"/search">) {
  const user = await requireUser();
  const sp = await searchParams;
  const q = (typeof sp.q === "string" ? sp.q : "").trim().slice(0, 100);
  const supabase = await createClient();
  const [tasks, clients, now] = q
    ? await Promise.all([
        listTasks({ q, limit: 30 }),
        user.role === "owner" ? supabase.from("clients").select("id, name").is("deleted_at", null).ilike("name", likePattern(q)).limit(10).then((r) => r.data ?? []) : Promise.resolve([]),
        requestNow(),
      ])
    : [[], [], new Date(0)];
  return (
    <>
      <PageHeader title="بحث" />
      <form action="/search" className="mb-6">
        <label htmlFor="q" className="sr-only">ابحث</label>
        <input id="q" name="q" defaultValue={q} autoFocus placeholder="ابحث في المهام والعملاء…" className="min-h-12 w-full rounded-full border border-line bg-ink px-5 text-base focus:border-accent focus:outline-none" />
      </form>
      {q && clients.length > 0 && (
        <section className="mb-6">
          <h2 className="mb-2 text-sm text-muted">العملاء</h2>
          <ul className="flex flex-wrap gap-2">
            {clients.map((c) => <li key={c.id}><Link href={`/clients/${c.id}`} className="inline-flex min-h-10 items-center rounded-full border border-line px-4 text-sm hover:border-accent">{c.name}</Link></li>)}
          </ul>
        </section>
      )}
      {q && (tasks.length ? (
        <section>
          <h2 className="mb-2 text-sm text-muted">المهام</h2>
          <TaskList tasks={tasks} now={now} showAssignee={user.role === "owner"} />
        </section>
      ) : clients.length === 0 && <Empty title="لا نتائج" hint="جرّب كلمة أخرى." />)}
    </>
  );
}
