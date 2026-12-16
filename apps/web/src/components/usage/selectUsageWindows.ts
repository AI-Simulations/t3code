import type { LimitPoolWindow } from "@t3tools/shared/usageLimits";

export function selectUsageWindows<T extends Pick<LimitPoolWindow, "kind">>(
  windows: readonly T[],
  period: "both" | "session" | "weekly",
) {
  if (period !== "both") return windows.filter((window) => window.kind === period);
  const standard = windows.filter(
    (window) => window.kind === "session" || window.kind === "weekly",
  );
  return standard.length ? standard : windows;
}

export function usageWindowLabel(
  window: Pick<LimitPoolWindow, "kind" | "label" | "members">,
): string {
  const label = window.label.replace(/\bClaude and GPT\b/gi, "Claude & GPT");
  const fiveHours =
    window.kind === "session" &&
    window.members.every(({ window }) => window.windowDurationMins === 300);
  if (!fiveHours) return label;
  if (/^session$/i.test(label)) return "5h";
  return label.replace(/\bsession$/i, "5h");
}
