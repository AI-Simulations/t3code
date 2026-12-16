import { ProviderDriverKind } from "@t3tools/contracts";
import { collectLimitPools, type LimitAccount } from "@t3tools/shared/usageLimits";
import { expect, it } from "vite-plus/test";
import { page } from "vite-plus/test/browser";
import "~/index.css";
import { render } from "../../../test/render";
import { UsageBarControls } from "./UsageBar";

const accounts = ["codex", "cursor"].map((driver, index): LimitAccount => ({
  key: driver,
  driver: ProviderDriverKind.make(driver),
  displayName: null,
  email: undefined,
  plan: undefined,
  accentColor: undefined,
  environments: [],
  sourceLabel: null,
  redeem: null,
  limits: {
    checkedAt: "2026-12-15T12:00:00Z",
    windows: [
      {
        kind: "session",
        label: "Session",
        id: "a",
        usedPercent: 35 - index,
        windowDurationMins: 300,
      },
      { kind: "weekly", label: "Weekly", id: "b", usedPercent: 60 },
    ],
  },
}));

it("switches providers and filters usage without changing threads", async () => {
  await page.viewport(390, 844);
  await using _screen = await render(
    <UsageBarControls pools={collectLimitPools(accounts, Date.parse("2026-12-15T12:00:00Z"))} />,
  );
  await expect.element(page.getByText("5h")).toBeVisible();
  await expect.element(page.getByText("65%")).toBeVisible();
  await expect.element(page.getByText("40%")).toBeVisible();
  await page.getByLabelText("Usage provider").selectOptions("cursor");
  await expect.element(page.getByText("66%")).toBeVisible();
  await page.getByLabelText("Usage windows").selectOptions("weekly");
  await expect.element(page.getByText("66%")).not.toBeInTheDocument();
  await expect.element(page.getByText("40%")).toBeVisible();
  await page.getByRole("button", { name: "Show usage consumed" }).click();
  await expect.element(page.getByText("60%")).toBeVisible();
  await page.getByRole("button", { name: "Show remaining usage" }).click();
});
