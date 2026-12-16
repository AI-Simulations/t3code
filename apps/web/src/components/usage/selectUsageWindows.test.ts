import { expect, it } from "vite-plus/test";
import { selectUsageWindows } from "./selectUsageWindows";

it("keeps all matching limits and never substitutes a different requested period", () => {
  const session = { kind: "session" } as const;
  const weekly = { kind: "weekly" } as const;
  const all = [session, weekly, weekly];
  expect(selectUsageWindows(all, "both")).toEqual(all);
  expect(selectUsageWindows(all, "weekly")).toEqual([weekly, weekly]);
  expect(selectUsageWindows(all, "session")).toEqual([session]);
  expect(selectUsageWindows([weekly], "session")).toEqual([]);
});
