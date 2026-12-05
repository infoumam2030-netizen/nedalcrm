import { describe, expect, it } from "vitest";
import { computeScore } from "./performance";

const W = { w_completion: 35, w_punctuality: 30, w_quality: 25, w_communication: 10 };
const t = (status: string, due: string, sub: string | null = null) => ({ status, due_at: due, first_submitted_at: sub });

describe("computeScore", () => {
  it("returns nulls with no data", () => {
    const s = computeScore([], [], W);
    expect(s.total).toBeNull();
    expect(s.completion).toBeNull();
  });
  it("scores completion, punctuality and quality and re-weights without communication", () => {
    const s = computeScore([
      t("approved", "2026-12-05T12:00:00Z", "2026-12-05T11:00:00Z"), // on time
      t("delivered", "2026-12-05T12:00:00Z", "2026-12-05T13:00:00Z"), // late
      t("in_progress", "2026-12-06T12:00:00Z"),
      t("cancelled", "2026-12-01T12:00:00Z"),
    ], [5, 4], W);
    expect(s.counts).toEqual({ due: 3, done: 2, submitted: 2, onTime: 1, rated: 2 });
    expect(s.completion).toBe(67);
    expect(s.punctuality).toBe(50);
    expect(s.quality).toBe(90);
    expect(s.communication).toBeNull();
    // (66.67*35 + 50*30 + 90*25) / 90 = 67.59
    expect(s.total).toBe(68);
  });
  it("ignores invalid ratings", () => {
    expect(computeScore([], [0, 6, 3], W).quality).toBe(60);
  });
});
