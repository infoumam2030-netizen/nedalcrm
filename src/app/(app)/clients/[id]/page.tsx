import { notFound } from "next/navigation";
import { Plus } from "lucide-react";
import { TaskList } from "@/components/tasks/task-list";
import { DemoTag } from "@/components/ui/badges";
import { Card, SectionTitle } from "@/components/ui/card";
import { Empty, LinkButton, PageHeader } from "@/components/ui/page";
import { requireOwner } from "@/server/auth";
import { listPeople, listTasks } from "@/server/data";
import { requestNow } from "@/server/now";
import { createClient } from "@/server/supabase";
import { updateClientAction } from "../actions";
import { ClientForm } from "../client-form";
import { CLIENT_STATUS_LABEL } from "@/lib/domain/client";

export default async function ClientPage({ params }: PageProps<"/clients/[id]">) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  await requireOwner();
  const supabase = await createClient();
  const [{ data: client }, { data: contact }, tasks, people, now] = await Promise.all([
    supabase.from("clients").select("*").eq("id", id).is("deleted_at", null).maybeSingle(),
    supabase.from("client_contacts").select("*").eq("client_id", id).maybeSingle(),
    listTasks({ clientId: id }),
    listPeople({ activeOnly: true }),
    requestNow(),
  ]);
  if (!client) notFound();
  const open = tasks.filter((t) => !["approved", "delivered", "cancelled"].includes(t.status));
  const doneTasks = tasks.filter((t) => ["approved", "delivered"].includes(t.status));
  return (
    <>
      <PageHeader
        title={client.name}
        hint={<span className="flex items-center gap-2">{CLIENT_STATUS_LABEL[client.status]} {client.is_demo && <DemoTag />}</span>}
        actions={<LinkButton href={`/tasks/new?client=${id}`} variant="accent"><Plus className="size-4" aria-hidden /> مهمة لهذا العميل</LinkButton>}
      />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_26rem]">
        <div className="min-w-0 space-y-6">
          <section>
            <h2 className="mb-3 text-base font-semibold">المهام المفتوحة <span className="num text-muted">({open.length})</span></h2>
            {open.length ? <TaskList tasks={open} now={now} /> : <Empty title="لا توجد مهام مفتوحة" />}
          </section>
          {doneTasks.length > 0 && (
            <section>
              <h2 className="mb-3 text-base font-semibold">المنجزة <span className="num text-muted">({doneTasks.length})</span></h2>
              <TaskList tasks={doneTasks.slice(0, 20)} now={now} />
            </section>
          )}
        </div>
        <Card>
          <SectionTitle title="بيانات العميل" />
          <div className="px-5 pb-5">
            <ClientForm
              action={updateClientAction.bind(null, id)}
              initial={{ ...client, ...(contact ?? {}), name: client.name, status: client.status }}
              people={people}
              submitLabel="حفظ"
            />
          </div>
        </Card>
      </div>
    </>
  );
}
