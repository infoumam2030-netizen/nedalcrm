import "server-only";
import { refresh } from "next/cache";
import type { ActionState } from "@/lib/action-state";
import { toArabicError } from "@/lib/errors";

type PgError = { code?: string; message?: string } | null;

/** Turns a Supabase result into an ActionState and refreshes the page on success. */
export function done(error: PgError, okMessage: string, values?: Record<string, string>): ActionState {
  if (error) {
    console.error("[action]", error.code, error.message);
    return { ok: false, message: toArabicError(error), values };
  }
  refresh();
  return { ok: true, message: okMessage };
}
