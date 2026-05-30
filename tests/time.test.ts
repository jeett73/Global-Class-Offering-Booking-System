import { describe, expect, it } from "vitest";
import { localIntervalToUtc, toLocal } from "../src/time";

describe("timezone conversion", () => {
  it("converts teacher local times to UTC and parent local times", () => {
    const interval = localIntervalToUtc("2026-06-06T18:00:00", "2026-06-06T19:00:00", "Asia/Kolkata");

    expect(interval.startsAt).toBe("2026-06-06T12:30:00.000Z");
    expect(interval.endsAt).toBe("2026-06-06T13:30:00.000Z");
    expect(toLocal(interval.startsAt, "America/Los_Angeles")).toBe("2026-06-06T05:30:00-07:00");
  });
});
