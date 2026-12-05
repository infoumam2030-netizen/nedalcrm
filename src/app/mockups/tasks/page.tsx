import { connection } from "next/server";
import type { Metadata } from "next";
import { Filter, Plus } from "lucide-react";
import { OwnerShell } from "@/components/shell/owner-shell";
import { DemoTag, OverdueBadge, PriorityLabel, StatusBadge } from "@/components/ui/badges";
import { demoTasks } from "@/lib/mock/demo";
import { isOverdue, TASK_STATUS_LABEL, type TaskStatus } from "@/lib/domain/task";
import { relativeDue } from "@/lib/time/riyadh";

export const metadata: Metadata = { title: "المشاريع والمهام" };
const COLUMNS: TaskStatus[] = ["todo", "in_progress", "in_review", "revisions_required", "delivered"];

export default async function TasksMock() {
  await connection(); // render per request: deadlines are relative to now
  const now = new Date();
  const tasks = demoTasks(now);
  return (
    <OwnerShell active="المشاريع والمهام">
      <div className="mx-auto max-w-7xl animate-rise-in">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold">المهام</h1>
          <DemoTag />
          <a href="/mockups/tasks/new" className="btn-shine ms-auto inline-flex min-h-11 items-center gap-2 rounded-full bg-accent px-5 text-sm font-medium text-accent-ink">
            <Plus className="size-4" />مهمة جديدة
          </a>
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-2 text-sm">
          {["قائمة", "كانبان", "تقويم"].map((v, i) => (
            <button key={v} className={`rounded-full px-4 py-2 ${i === 0 ? "bg-offwhite text-void" : "border border-line text-muted"}`}>{v}</button>
          ))}
          <span className="mx-1 h-5 w-px bg-line" />
          {["مهامي", "المتأخرة", "قائمة المراجعة", "المكتملة"].map((v) => (
            <button key={v} className="rounded-full border border-line px-4 py-2 text-muted hover:text-offwhite">{v}</button>
          ))}
          <button className="inline-flex items-center gap-1.5 rounded-full border border-line px-4 py-2 text-muted"><Filter className="size-4" />تصفية</button>
        </div>

        {/* List view */}
        <div className="mt-5 overflow-hidden rounded-2xl border border-line">
          <table className="w-full text-sm">
            <thead className="hidden bg-ink text-xs text-muted md:table-header-group">
              <tr>
                {["#", "المهمة", "العميل", "المسؤول", "الأولوية", "الموعد", "الحالة"].map((h) => (
                  <th key={h} className="px-4 py-3 text-start font-normal">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {tasks.map((t) => {
                const late = isOverdue(t, now);
                const rel = relativeDue(t.dueAt, now);
                return (
                  <tr key={t.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 hover:bg-ink md:table-row md:p-0">
                    <td className="num text-xs text-dim md:px-4 md:py-3">T-{t.number}</td>
                    <td className="w-full font-medium md:w-auto md:px-4 md:py-3">{t.title}</td>
                    <td className="text-xs text-muted md:px-4 md:py-3 md:text-sm">{t.client}</td>
                    <td className="hidden md:table-cell md:px-4 md:py-3 text-muted">{t.assignee}</td>
                    <td className="md:px-4 md:py-3"><PriorityLabel priority={t.priority} /></td>
                    <td className={`text-xs md:px-4 md:py-3 ${late ? "text-danger" : "text-muted"}`}>{["delivered", "approved"].includes(t.status) ? "—" : rel.text}</td>
                    <td className="flex gap-1.5 md:table-cell md:px-4 md:py-3">
                      {late ? <OverdueBadge /> : null} <StatusBadge status={t.status} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Kanban preview */}
        <h2 className="mt-10 mb-3 text-base font-semibold">عرض كانبان</h2>
        <div className="flex gap-4 overflow-x-auto pb-4">
          {COLUMNS.map((c) => {
            const items = tasks.filter((t) => t.status === c);
            return (
              <div key={c} className="w-72 shrink-0 rounded-2xl border border-line bg-ink p-3">
                <div className="flex items-center justify-between px-1 pb-3 text-sm">
                  <span>{TASK_STATUS_LABEL[c]}</span>
                  <span className="num text-xs text-muted">{items.length}</span>
                </div>
                <div className="space-y-2">
                  {items.map((t) => (
                    <div key={t.id} className="rounded-xl border border-line bg-graphite p-3">
                      <div className="text-sm font-medium">{t.title}</div>
                      <div className="mt-1 text-xs text-muted">{t.client}</div>
                      <div className="mt-3 flex items-center justify-between">
                        <PriorityLabel priority={t.priority} />
                        {isOverdue(t, now) && <OverdueBadge />}
                      </div>
                    </div>
                  ))}
                  {items.length === 0 && <p className="px-1 py-6 text-center text-xs text-dim">لا توجد مهام</p>}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </OwnerShell>
  );
}
