/** Result returned by every form Server Action. `values` re-fills the form after an error. */
export type ActionState = {
  ok: boolean;
  message?: string;
  fieldErrors?: Record<string, string[] | undefined>;
  values?: Record<string, string>;
  /** Extra non-secret output for the UI (e.g. a one-time invite link shown to the owner). */
  data?: Record<string, string>;
};

export const initialState: ActionState = { ok: false };

export function formValues(fd: FormData): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of fd.entries()) {
    if (typeof v === "string" && !k.startsWith("$ACTION") && !/password/i.test(k)) out[k] = v;
  }
  return out;
}
