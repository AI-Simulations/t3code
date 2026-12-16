import { useAtomValue } from "@effect/atom-react";
import {
  type LimitPool,
  collectLimitAccounts,
  collectLimitPools,
  displayLimitWindows,
  usageLimitDisplayPercent,
} from "@t3tools/shared/usageLimits";
import { Atom } from "effect/reactivity";
import { Schema } from "effect";
import { useGT } from "gt-react";
import { useLocalStorage } from "../../hooks/useLocalStorage";
import { updateClientSettings, useClientSettings } from "../../hooks/useSettings";
import { environmentPresentations } from "../../state/presentation";
import { providerClients } from "../settings/providerDriverMeta";
import { selectUsageWindows } from "./selectUsageWindows";

const Period = Schema.Literals(["both", "session", "weekly"]);

const isPeriod = Schema.is(Period);
const poolsAtom = Atom.make((get) =>
  collectLimitPools(
    collectLimitAccounts(get(environmentPresentations.presentationsWithProvidersAtom)),
    Date.now(),
  ),
);

export function UsageBar() {
  return <UsageBarControls pools={useAtomValue(poolsAtom)} />;
}

export function UsageBarControls({ pools }: { readonly pools: readonly LimitPool[] }) {
  const gt = useGT();
  const [driver, setDriver] = useLocalStorage("usage-bar-provider", "", Schema.String);
  const [period, setPeriod] = useLocalStorage("usage-bar-period", "both", Period);
  const showUsed = useClientSettings((settings) => settings.usageLimitsShowUsed);
  const pool = pools.find((entry) => entry.driver === driver) ?? pools[0];
  const windows = pool ? selectUsageWindows(displayLimitWindows(pool), period) : [];

  return (
    <div className="flex shrink-0 justify-end border-t border-border/50 px-2 text-xs text-muted-foreground tabular-nums">
      <div className="flex min-h-7 min-w-0 items-center gap-2 overflow-x-auto whitespace-nowrap">
        {pool ? (
          <>
            <select
              aria-label={gt`Usage provider`}
              className="max-w-32 shrink-0 cursor-pointer bg-background text-foreground"
              value={pool.driver}
              onChange={(event) => setDriver(event.currentTarget.value)}
            >
              {pools.map(({ driver }) => (
                <option key={driver} value={driver}>
                  {providerClients.get(driver)?.label ?? driver}
                </option>
              ))}
            </select>
            <select
              aria-label={gt`Usage windows`}
              className="shrink-0 cursor-pointer bg-background"
              value={period}
              onChange={(event) => {
                const value = event.currentTarget.value;
                if (isPeriod(value)) setPeriod(value);
              }}
            >
              <option value="both">{gt`Both`}</option>
              <option value="session">{gt`Session`}</option>
              <option value="weekly">{gt`Weekly`}</option>
            </select>
            {windows.length === 0
              ? gt`Unavailable`
              : windows.map((window) => {
                  const percent = usageLimitDisplayPercent(window.remainingPercent, showUsed);
                  const fiveHours =
                    window.kind === "session" &&
                    window.members.every(({ window }) => window.windowDurationMins === 300);
                  return (
                    <span
                      key={JSON.stringify([window.kind, window.id])}
                      className="flex items-center gap-1"
                    >
                      <span>{fiveHours && window.label === "Session" ? gt`5h` : window.label}</span>
                      <span className="hidden h-1 w-10 overflow-hidden rounded-full bg-muted sm:block">
                        <span
                          className="block h-full bg-primary"
                          style={{ width: percent + "%" }}
                        />
                      </span>
                      <strong className="font-medium text-foreground">{percent}%</strong>
                    </span>
                  );
                })}
            <button
              type="button"
              className="cursor-pointer hover:text-foreground"
              aria-label={showUsed ? gt`Show remaining usage` : gt`Show usage consumed`}
              onClick={() => void updateClientSettings({ usageLimitsShowUsed: !showUsed })}
            >
              {showUsed ? gt`used` : gt`left`}
            </button>
          </>
        ) : (
          gt`Usage limits unavailable`
        )}
      </div>
    </div>
  );
}
