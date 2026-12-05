import { PageHeader } from "@/components/ui/page";
import { toRiyadhInput } from "@/lib/time/riyadh";
import { requireOwner } from "@/server/auth";
import { listCategories, listClients, listPeople } from "@/server/data";
import { requestNow } from "@/server/now";
import { NewTaskForm } from "./new-task-form";

export default async function NewTaskPage({ searchParams }: PageProps<"/tasks/new">) {
  await requireOwner();
  const sp = await searchParams;
  const [clients, people, categories, now] = await Promise.all([listClients(), listPeople({ activeOnly: true }), listCategories(), requestNow()]);
  const tomorrow = new Date(now.getTime() + 24 * 3600 * 1000);
  tomorrow.setUTCMinutes(0, 0, 0);
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="مهمة جديدة" hint="الحقول الأربعة الأولى تكفي لإنشاء المهمة. الباقي اختياري." />
      <NewTaskForm
        clients={clients}
        people={people}
        categories={categories}
        defaultDue={toRiyadhInput(tomorrow)}
        defaultClient={typeof sp.client === "string" ? sp.client : ""}
      />
    </div>
  );
}
