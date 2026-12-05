import { describe, expect, it } from "vitest";
import { canTransition, isOverdue, TASK_STATUSES, TRANSITIONS } from "./task";

const now = new Date("2026-12-05T09:00:00Z");
const past = new Date("2026-12-04T09:00:00Z");
const future = new Date("2026-12-06T09:00:00Z");

describe("isOverdue", () => {
  it("is overdue when due time passed and task still open", () => {
    for (const s of ["todo", "in_progress", "in_review", "revisions_required", "blocked"] as const) {
      expect(isOverdue({ status: s, dueAt: past }, now)).toBe(true);
    }
  });
  it("is never overdue once approved, delivered or cancelled", () => {
    for (const s of ["approved", "delivered", "cancelled"] as const) {
      expect(isOverdue({ status: s, dueAt: past }, now)).toBe(false);
    }
  });
  it("is not overdue before the due time", () => {
    expect(isOverdue({ status: "todo", dueAt: future }, now)).toBe(false);
  });
  it("is not overdue at exactly the due instant", () => {
    expect(isOverdue({ status: "todo", dueAt: now }, now)).toBe(false);
  });
});

describe("transitions", () => {
  it("covers every status", () => {
    expect(Object.keys(TRANSITIONS).sort()).toEqual([...TASK_STATUSES].sort());
  });
  it("assignee cannot approve their own task", () => {
    expect(canTransition("in_review", "approved", ["assignee"])).toBe(false);
  });
  it("reviewer can approve or request revisions", () => {
    expect(canTransition("in_review", "approved", ["reviewer"])).toBe(true);
    expect(canTransition("in_review", "revisions_required", ["reviewer"])).toBe(true);
  });
  it("assignee can start, submit and resubmit", () => {
    expect(canTransition("todo", "in_progress", ["assignee"])).toBe(true);
    expect(canTransition("in_progress", "in_review", ["assignee"])).toBe(true);
    expect(canTransition("revisions_required", "in_review", ["assignee"])).toBe(true);
  });
  it("only owner cancels", () => {
    expect(canTransition("in_progress", "cancelled", ["assignee", "reviewer"])).toBe(false);
    expect(canTransition("in_progress", "cancelled", ["owner"])).toBe(true);
  });
  it("delivered is terminal", () => {
    for (const s of TASK_STATUSES) expect(canTransition("delivered", s, ["owner"])).toBe(false);
  });
});
