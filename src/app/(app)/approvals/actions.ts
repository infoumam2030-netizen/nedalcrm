"use server";

import { z } from "zod";
import { formValues, type ActionState } from "@/lib/action-state";
import { optionalText, uuid } from "@/lib/validation/common";
import { done } from "@/server/act";
import { requireOwner } from "@/server/auth";
import { createClient } from "@/server/supabase";

const schema = z.object({ decision: z.enum(["approve", "reject"]), excused: z.string().optional(), note: optionalText(2000) });

export async function decideDueRequest(requestId: string, _: ActionState, fd: FormData): Promise<ActionState> {
  await requireOwner();
  const values = formValues(fd);
  const p = schema.safeParse(values);
  if (!p.success) return { ok: false, message: "قرار غير صالح.", values };
  const supabase = await createClient();
  const { error } = await supabase.rpc("decide_due_date_request", {
    p_request_id: uuid.parse(requestId), p_approve: p.data.decision === "approve",
    p_excused: p.data.excused === "on", p_note: p.data.note,
  });
  return done(error, p.data.decision === "approve" ? "تمت الموافقة على التمديد." : "تم رفض الطلب.", values);
}
