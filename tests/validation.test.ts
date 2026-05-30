import { describe, expect, it } from "vitest";
import { addSessionSchema } from "../src/validation";

describe("request validation", () => {
  it("accepts teacher-local session datetimes without an offset", () => {
    const result = addSessionSchema.safeParse({
      teacherId: "11111111-1111-1111-1111-111111111111",
      localStart: "2026-06-06T18:00:00",
      localEnd: "2026-06-06T19:00:00"
    });

    expect(result.success).toBe(true);
  });

  it("rejects offset datetimes for teacher-local session input", () => {
    const result = addSessionSchema.safeParse({
      teacherId: "11111111-1111-1111-1111-111111111111",
      localStart: "2026-06-06T18:00:00Z",
      localEnd: "2026-06-06T19:00:00+05:30"
    });

    expect(result.success).toBe(false);
  });
});
