/**
 * Indicative performance score (Phase 01). Pure function so it is unit-tested.
 * Components (0–100 each, null when there is no data yet):
 *  - completion:   tasks approved/delivered ÷ tasks due in the period (cancelled excluded)
 *  - punctuality:  first submissions made on or before the due time ÷ submitted tasks
 *                  (an approved, excused extension moves the due time, so it is not penalised)
 *  - quality:      average reviewer rating (1–5) × 20
 *  - communication: not measured automatically in Phase 01 → null
 * The total re-weights over the components that have data, using the current
 * versioned scoring_rules weights.
 */
export type PerfTask = {
  status: string;
  due_at: string;
  first_submitted_at: string | null;
};
export type Weights = { w_completion: number; w_punctuality: number; w_quality: number; w_communication: number };
export type Score = {
  completion: number | null;
  punctuality: number | null;
  quality: number | null;
  communication: number | null;
  total: number | null;
  counts: { due: number; done: number; submitted: number; onTime: number; rated: number };
};

const DONE = new Set(["approved", "delivered"]);

export function computeScore(tasks: PerfTask[], ratings: number[], w: Weights): Score {
  const live = tasks.filter((t) => t.status !== "cancelled");
  const done = live.filter((t) => DONE.has(t.status)).length;
  const submitted = live.filter((t) => t.first_submitted_at);
  const onTime = submitted.filter((t) => new Date(t.first_submitted_at!).getTime() <= new Date(t.due_at).getTime()).length;
  const valid = ratings.filter((r) => Number.isFinite(r) && r >= 1 && r <= 5);

  const completion = live.length ? (done / live.length) * 100 : null;
  const punctuality = submitted.length ? (onTime / submitted.length) * 100 : null;
  const quality = valid.length ? (valid.reduce((a, b) => a + b, 0) / valid.length) * 20 : null;
  const communication = null;

  const parts: [number | null, number][] = [
    [completion, w.w_completion], [punctuality, w.w_punctuality], [quality, w.w_quality], [communication, w.w_communication],
  ];
  const used = parts.filter(([v]) => v !== null) as [number, number][];
  const wsum = used.reduce((a, [, wt]) => a + wt, 0);
  const total = used.length && wsum > 0 ? used.reduce((a, [v, wt]) => a + v * wt, 0) / wsum : null;
  const r = (v: number | null) => (v === null ? null : Math.round(v));
  return {
    completion: r(completion), punctuality: r(punctuality), quality: r(quality), communication, total: r(total),
    counts: { due: live.length, done, submitted: submitted.length, onTime, rated: valid.length },
  };
}
