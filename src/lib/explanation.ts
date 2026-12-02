
import type { AvailabilityResult } from "./availability";

export interface ExplanationContext {
  roomLabel: string;
  start: number;
  end: number;
  isAvailable: boolean;
  reasonCode: string;
}

export interface ExplanationResponse {
  explanation: string;
  source: "mock" | "fallback";
}

const MAX_EXPLANATION_LENGTH = 240;
const MAX_ROOM_LENGTH = 60;

export function reasonCodeFromResult(result: AvailabilityResult): string {
  if (result.status === "available") return "AVAILABLE";

  const reasons = result.reasons.join(" ");

  if (/blocked/i.test(reasons)) return "BLOCKED";
  if (/overlap/i.test(reasons)) return "OVERLAP";
  if (/strictly after now/i.test(reasons)) return "PAST_TIME";
  if (/exceeds|duration/i.test(reasons)) return "TOO_LONG";

  return "INVALID_REQUEST";
}

export function validateExplanationContext(
  value: ExplanationContext
): boolean {
  return (
    typeof value.roomLabel === "string" &&
    value.roomLabel.trim().length > 0 &&
    value.roomLabel.length <= MAX_ROOM_LENGTH &&
    Number.isInteger(value.start) &&
    Number.isInteger(value.end) &&
    value.start >= 0 &&
    value.end <= 1440 &&
    value.start < value.end &&
    typeof value.isAvailable === "boolean" &&
    typeof value.reasonCode === "string" &&
    /^[A-Z_]{1,30}$/.test(value.reasonCode) &&
    (value.isAvailable
      ? value.reasonCode === "AVAILABLE"
      : value.reasonCode !== "AVAILABLE")
  );
}

function safeMessage(context: ExplanationContext): string {
  if (context.isAvailable) {
    return "The room is available for the selected time. No booking has been made.";
  }

  switch (context.reasonCode) {
    case "BLOCKED":
      return "The room is blocked, so it is unavailable for the selected time.";

    case "OVERLAP":
      return "The selected time overlaps with an existing booking, so the room is unavailable.";

    case "PAST_TIME":
      return "The requested start time must be after the current demo time, so this request is unavailable.";

    case "TOO_LONG":
      return "The requested duration is longer than the 120-minute limit, so this request is unavailable.";

    default:
      return "The requested time is unavailable because it does not meet the booking rules.";
  }
}

export function fallbackExplanation(
  context: ExplanationContext
): ExplanationResponse {
  return {
    explanation: safeMessage(context),
    source: "fallback",
  };
}

export async function mockExplainAvailability(
  context: ExplanationContext,
  options: {
    simulateFailure?: boolean;
    simulateTimeout?: boolean;
  } = {}
): Promise<ExplanationResponse> {
  if (!validateExplanationContext(context)) {
    throw new Error("Invalid explanation context");
  }

  if (options.simulateFailure) {
    throw new Error("Simulated adapter failure");
  }

  if (options.simulateTimeout) {
    return new Promise<ExplanationResponse>(() => {});
  }

  const explanation = safeMessage(context);

  if (
    !explanation.trim() ||
    explanation.length > MAX_EXPLANATION_LENGTH ||
    explanation.split(/[.!?]+/).filter(Boolean).length > 2
  ) {
    throw new Error("Invalid explanation output");
  }

  return {
    explanation,
    source: "mock",
  };
}

export async function explainWithFallback(
  context: ExplanationContext,
  options: {
    simulateFailure?: boolean;
    simulateTimeout?: boolean;
    timeoutMs?: number;
  } = {}
): Promise<ExplanationResponse> {
  if (!validateExplanationContext(context)) {
    throw new Error("Invalid explanation context");
  }

  let timeoutId: ReturnType<typeof setTimeout> | undefined;

  try {
    return await Promise.race([
      mockExplainAvailability(context, options),
      new Promise<ExplanationResponse>((_, reject) => {
        timeoutId = setTimeout(
          () => reject(new Error("Adapter timeout")),
          options.timeoutMs ?? 800
        );
      }),
    ]);
  } catch {
    return fallbackExplanation(context);
  } finally {
    if (timeoutId !== undefined) clearTimeout(timeoutId);
  }
}
