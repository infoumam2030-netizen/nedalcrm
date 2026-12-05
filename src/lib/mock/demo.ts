/**
 * DEMO DATA FOR PHASE 00 MOCKUPS ONLY.
 * Not real business data. Based on the single demo client defined in the
 * master prompt §30 ("مطعم المثال"). Every record carries demo: true.
 * Phase 01 replaces all of this with database queries.
 */
import type { TaskPriority, TaskStatus } from "@/lib/domain/task";

export type DemoTask = {
  demo: true;
  id: string;
  number: number;
  title: string;
  client: string;
  category: string;
  assignee: string;
  priority: TaskPriority;
  status: TaskStatus;
  dueAt: Date;
  estimatedHours: number;
};

const HOUR = 3_600_000;

export function demoTasks(now: Date): DemoTask[] {
  const at = (h: number) => new Date(now.getTime() + h * HOUR);
  return [
    { demo: true, id: "t1", number: 1001, title: "إعداد خطة محتوى الشهر", client: "مطعم المثال", category: "صناعة المحتوى", assignee: "عضو فريق تجريبي", priority: "normal", status: "delivered", dueAt: at(-96), estimatedHours: 6 },
    { demo: true, id: "t2", number: 1002, title: "تصوير الأكل", client: "مطعم المثال", category: "تصوير", assignee: "عضو فريق تجريبي", priority: "high", status: "in_progress", dueAt: at(5), estimatedHours: 4 },
    { demo: true, id: "t3", number: 1003, title: "إعداد حملة إعلانية", client: "مطعم المثال", category: "حملات إعلانية", assignee: "عضو فريق تجريبي", priority: "urgent", status: "todo", dueAt: at(-20), estimatedHours: 5 },
    { demo: true, id: "t4", number: 1004, title: "تصميم منشورات الشهر", client: "مطعم المثال", category: "تصميم جرافيكي", assignee: "عضو فريق تجريبي", priority: "normal", status: "in_review", dueAt: at(28), estimatedHours: 8 },
  ];
}

export const DEMO_CLIENT = {
  demo: true as const,
  name: "مطعم المثال",
  packageMonthlySar: "2000.00", // before VAT
  contractStart: "2026-11-01",
  renewal: "2027-02-01",
};

export const DEMO_INVOICE = {
  demo: true as const,
  subtotal: "2000.00",
  vat: "300.00",
  total: "2300.00",
  status: "مدفوعة",
};
