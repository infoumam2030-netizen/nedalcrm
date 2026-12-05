import { describe, expect, it } from "vitest";
import { greeting, riyadhHour } from "./riyadh";

describe("Riyadh time", () => {
  it("converts UTC to Riyadh (UTC+3, no DST)", () => {
    expect(riyadhHour(new Date("2026-12-05T00:30:00Z"))).toBe(3);
    expect(riyadhHour(new Date("2026-07-01T21:00:00Z"))).toBe(0);
  });
  it("says صباح الخير in the Riyadh morning even when UTC is still the previous day", () => {
    expect(greeting(new Date("2026-12-05T02:00:00Z"))).toBe("صباح الخير"); // 05:00 Riyadh
  });
  it("says مساء الخير from noon Riyadh", () => {
    expect(greeting(new Date("2026-12-05T09:00:00Z"))).toBe("مساء الخير"); // 12:00 Riyadh
    expect(greeting(new Date("2026-12-05T08:59:00Z"))).toBe("صباح الخير"); // 11:59 Riyadh
  });
});

import { relativeDue } from "./riyadh";
describe("relativeDue", () => {
  const now = new Date("2026-12-05T09:00:00Z");
  it("formats future and past", () => {
    expect(relativeDue(new Date("2026-12-05T14:00:00Z"), now)).toEqual({ text: "خلال 5 س", late: false });
    expect(relativeDue(new Date("2026-12-04T13:00:00Z"), now)).toEqual({ text: "متأخرة 20 س", late: true });
    expect(relativeDue(new Date("2026-12-05T09:30:00Z"), now)).toEqual({ text: "خلال 30 د", late: false });
    expect(relativeDue(new Date("2026-12-09T09:00:00Z"), now)).toEqual({ text: "خلال 4 يوم", late: false });
  });
});

import { riyadhDateKey, toRiyadhInput } from "./riyadh";
describe("Riyadh calendar helpers", () => {
  it("puts 22:30 UTC on the next Riyadh day", () => {
    expect(riyadhDateKey(new Date("2026-12-05T22:30:00Z"))).toBe("2026-12-06");
  });
  it("round-trips datetime-local input as +03:00", () => {
    const v = toRiyadhInput(new Date("2026-12-05T12:15:00Z"));
    expect(v).toBe("2026-12-05T15:15");
    expect(new Date(`${v}:00+03:00`).toISOString()).toBe("2026-12-05T12:15:00.000Z");
  });
});
