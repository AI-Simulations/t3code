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
