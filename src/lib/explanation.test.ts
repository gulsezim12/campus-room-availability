
import { describe, expect, it } from "vitest";
import {
  explainWithFallback,
  mockExplainAvailability,
  reasonCodeFromResult,
  validateExplanationContext,
} from "./explanation";

const available = {
  roomLabel: "Room C",
  start: 660,
  end: 720,
  isAvailable: true,
  reasonCode: "AVAILABLE",
};

const overlap = {
  ...available,
  roomLabel: "Room A",
  isAvailable: false,
  reasonCode: "OVERLAP",
};

describe("mock explanation contract", () => {
  it("explains an available room", async () => {
    const response = await mockExplainAvailability(available);
    expect(response.explanation).toMatch(/available/);
    expect(response.explanation).toMatch(/No booking has been made/);
  });

  it("explains overlapping bookings", async () => {
    const response = await mockExplainAvailability(overlap);
    expect(response.explanation).toMatch(/unavailable/);
  });

  it("explains blocked rooms", async () => {
    const response = await mockExplainAvailability({
      ...overlap,
      reasonCode: "BLOCKED",
    });
    expect(response.explanation).toMatch(/blocked/);
  });

  it("rejects empty room labels", () => {
    expect(
      validateExplanationContext({ ...available, roomLabel: "" })
    ).toBe(false);
  });

  it("rejects overly long room labels", () => {
    expect(
      validateExplanationContext({
        ...available,
        roomLabel: "x".repeat(61),
      })
    ).toBe(false);
  });

  it("rejects invalid time intervals", () => {
    expect(
      validateExplanationContext({
        ...available,
        start: 720,
        end: 660,
      })
    ).toBe(false);
  });

  it("rejects inconsistent status", () => {
    expect(
      validateExplanationContext({
        ...available,
        reasonCode: "BLOCKED",
      })
    ).toBe(false);
  });

  it("uses fallback after an adapter error", async () => {
    const response = await explainWithFallback(overlap, {
      simulateFailure: true,
    });
    expect(response.source).toBe("fallback");
  });

  it("uses fallback after timeout", async () => {
    const response = await explainWithFallback(available, {
      simulateTimeout: true,
      timeoutMs: 10,
    });
    expect(response.source).toBe("fallback");
  });

  it("recognizes overlap results", () => {
    expect(
      reasonCodeFromResult({
        status: "unavailable",
        reasons: ["Overlaps existing booking [600, 660]"],
      })
    ).toBe("OVERLAP");
  });
});
