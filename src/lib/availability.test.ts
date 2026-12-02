
import { describe, expect, it } from "vitest";
import { checkAvailability } from "./availability";
import { reasonCodeFromResult } from "./explanation";

describe("checkAvailability regression tests", () => {
  const base = {
    now: 540,
    blocked: false,
    existing: [{ start: 600, end: 660 }],
  };

  it("rejects an overlapping booking", () => {
    const result = checkAvailability({
      ...base,
      candidateStart: 630,
      candidateEnd: 690,
    });
    expect(result.status).toBe("unavailable");
  });

  it("allows touching endpoints", () => {
    const result = checkAvailability({
      ...base,
      candidateStart: 660,
      candidateEnd: 720,
    });
    expect(result.status).toBe("available");
  });

  it("rejects a blocked room", () => {
    const result = checkAvailability({
      ...base,
      blocked: true,
      candidateStart: 660,
      candidateEnd: 720,
    });
    expect(result.status).toBe("unavailable");
  });
});

describe("overlap message and duration boundary (#1, #2)", () => {
  const base = {
    now: 540,
    blocked: false,
    existing: [{ start: 600, end: 660 }],
  };

  it("shows clock times and minutes in the overlap message", () => {
    const result = checkAvailability({ ...base, candidateStart: 630, candidateEnd: 690 });
    expect(result.status).toBe("unavailable");
    expect(result.reasons).toEqual([
      "Overlaps existing booking 10:00-11:00 (600-660 min).",
    ]);
  });

  it("keeps the OVERLAP reason code for the new message", () => {
    const result = checkAvailability({ ...base, candidateStart: 630, candidateEnd: 690 });
    expect(reasonCodeFromResult(result)).toBe("OVERLAP");
  });

  it("allows exactly 120 minutes", () => {
    const result = checkAvailability({ ...base, candidateStart: 780, candidateEnd: 900 });
    expect(result.status).toBe("available");
    expect(result.reasons).toEqual([]);
  });

  it("rejects 121 minutes with TOO_LONG", () => {
    const result = checkAvailability({ ...base, candidateStart: 780, candidateEnd: 901 });
    expect(result.status).toBe("unavailable");
    expect(result.reasons).toEqual([
      "Duration (121 min) exceeds the 120-minute maximum.",
    ]);
    expect(reasonCodeFromResult(result)).toBe("TOO_LONG");
  });

  it("shows 24:00 for a booking that ends at the end of the day", () => {
    const result = checkAvailability({
      ...base,
      existing: [{ start: 1380, end: 1440 }],
      candidateStart: 1400,
      candidateEnd: 1440,
    });
    expect(result.status).toBe("unavailable");
    expect(result.reasons).toEqual([
      "Overlaps existing booking 23:00-24:00 (1380-1440 min).",
    ]);
    expect(reasonCodeFromResult(result)).toBe("OVERLAP");
  });

  it("still allows a booking that touches the end of the existing one", () => {
    const result = checkAvailability({ ...base, candidateStart: 660, candidateEnd: 720 });
    expect(result.status).toBe("available");
    expect(reasonCodeFromResult(result)).toBe("AVAILABLE");
  });

  it("still rejects a blocked room", () => {
    const result = checkAvailability({
      ...base,
      blocked: true,
      candidateStart: 660,
      candidateEnd: 720,
    });
    expect(result.status).toBe("unavailable");
    expect(reasonCodeFromResult(result)).toBe("BLOCKED");
  });

  it("does not change the existing bookings", () => {
    const existing = [{ start: 600, end: 660 }];
    const before = structuredClone(existing);
    checkAvailability({ ...base, existing, candidateStart: 630, candidateEnd: 690 });
    expect(existing).toEqual(before);
  });
});
