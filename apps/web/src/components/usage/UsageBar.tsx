import { useAtomValue } from "@effect/atom-react";
import {
  type LimitPool,
  type LimitPoolWindow,
  collectLimitAccounts,
  collectLimitPools,
  displayLimitWindows,
  usageLimitDisplayPercent,
} from "@t3tools/shared/usageLimits";
import { Schema } from "effect";
import { Atom } from "effect/reactivity";
import { useGT } from "gt-react";
import {
  CalendarDaysIcon,
  CalendarRangeIcon,
  Clock3Icon,
  GaugeIcon,
  type LucideIcon,
} from "lucide-react";
import { useLocalStorage } from "../../hooks/useLocalStorage";
import { updateClientSettings, useClientSettings } from "../../hooks/useSettings";
import { environmentPresentations } from "../../state/presentation";
import { ProviderInstanceIcon } from "../chat/ProviderInstanceIcon";
import { providerClients } from "../settings/providerDriverMeta";
import { Select, SelectItem, SelectPopup, SelectTrigger, SelectValue } from "../ui/select";
import { Toggle, ToggleGroup } from "../ui/toggle-group";
import { selectUsageWindows, usageWindowLabel } from "./selectUsageWindows";
import { barColor } from "./usageProviders";

const Period = Schema.Literals(["both", "session", "weekly"]);

const isPeriod = Schema.is(Period);
const poolsAtom = Atom.make((get) =>
  collectLimitPools(
    collectLimitAccounts(get(environmentPresentations.presentationsWithProvidersAtom)),
    Date.now(),
  ),
);
const WINDOW_ICONS: Record<LimitPoolWindow["kind"], LucideIcon> = {
  session: Clock3Icon,
  weekly: CalendarDaysIcon,
  monthly: CalendarRangeIcon,
  other: GaugeIcon,
};

function providerLabel(driver: LimitPool["driver"]): string {
  return providerClients.get(driver)?.label ?? String(driver);
}

export function UsageBar() {
  return <UsageBarControls pools={useAtomValue(poolsAtom)} />;
}

function UsageWindowStat({
  window,
  showUsed,
  color,
}: {
  readonly window: LimitPoolWindow;
  readonly showUsed: boolean;
  readonly color: string;
}) {
  const gt = useGT();
  const percent = usageLimitDisplayPercent(window.remainingPercent, showUsed);
  const label = usageWindowLabel(window);
  const Icon = WINDOW_ICONS[window.kind];
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md bg-foreground/[0.045] px-2 py-1">
      <Icon className="size-3.5 shrink-0 text-muted-foreground/80" aria-hidden />
      <span className="text-muted-foreground">{label}</span>
      <span
        aria-hidden
        className="relative hidden h-1.5 w-9 overflow-hidden rounded-full bg-foreground/10 sm:block"
      >
        <span
          className="absolute inset-y-0 left-0 rounded-full"
          style={{ width: `${percent}%`, backgroundColor: color }}
        />
      </span>
      <strong className="font-semibold text-foreground">{percent}%</strong>
      <span className="sr-only">{showUsed ? gt`used` : gt`left`}</span>
    </span>
  );
}

export function UsageBarControls({ pools }: { readonly pools: readonly LimitPool[] }) {
  const gt = useGT();
  const [driver, setDriver] = useLocalStorage("usage-bar-provider", "", Schema.String);
  const [period, setPeriod] = useLocalStorage("usage-bar-period", "both", Period);
  const showUsed = useClientSettings((settings) => settings.usageLimitsShowUsed);
  const pool = pools.find((entry) => entry.driver === driver) ?? pools[0];
  const windows = pool ? selectUsageWindows(displayLimitWindows(pool), period) : [];
  const color = pool ? barColor(pool.driver) : "var(--foreground)";
  const selectedLabel = pool ? providerLabel(pool.driver) : null;

  return (
    <div className="flex shrink-0 justify-end border-t border-border/60 bg-background px-3 py-1.5 text-xs text-muted-foreground tabular-nums">
      <div className="flex max-w-full min-w-0 items-center gap-2 overflow-x-auto whitespace-nowrap [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:overflow-visible">
        {pool && selectedLabel ? (
          <>
            <Select
              value={pool.driver}
              onValueChange={(value) => {
                if (value !== null) setDriver(value);
              }}
            >
              <SelectTrigger
                aria-label={gt`Usage provider`}
                size="compact"
                variant="ghost"
                className="h-7 w-auto max-w-40 shrink-0"
              >
                <ProviderInstanceIcon
                  driverKind={pool.driver}
                  displayName={selectedLabel}
                  className="size-4"
                  iconClassName="size-4"
                />
                <SelectValue>
                  <span className="font-medium text-foreground">{selectedLabel}</span>
                </SelectValue>
              </SelectTrigger>
              <SelectPopup side="top" align="end" alignItemWithTrigger={false} className="min-w-44">
                {pools.map((entry) => {
                  const label = providerLabel(entry.driver);
                  return (
                    <SelectItem key={entry.driver} value={entry.driver}>
                      <span className="flex min-w-0 items-center gap-2">
                        <ProviderInstanceIcon
                          driverKind={entry.driver}
                          displayName={label}
                          className="size-4"
                          iconClassName="size-4"
                        />
                        <span className="truncate">{label}</span>
                      </span>
                    </SelectItem>
                  );
                })}
              </SelectPopup>
            </Select>
            <span aria-hidden className="h-4 w-px shrink-0 bg-border/70" />
            <div className="flex min-w-0 items-center gap-1.5 max-sm:shrink-0 sm:overflow-x-auto sm:[scrollbar-width:none] sm:[&::-webkit-scrollbar]:hidden">
              {windows.length === 0 ? (
                <span className="inline-flex items-center gap-1.5 rounded-md bg-foreground/[0.045] px-2 py-1">
                  <GaugeIcon className="size-3.5" aria-hidden />
                  {gt`Unavailable`}
                </span>
              ) : (
                windows.map((window) => (
                  <UsageWindowStat
                    key={JSON.stringify([window.kind, window.id])}
                    window={window}
                    showUsed={showUsed}
                    color={color}
                  />
                ))
              )}
            </div>
            <span aria-hidden className="h-4 w-px shrink-0 bg-border/70" />
            <ToggleGroup
              aria-label={gt`Usage windows`}
              className="shrink-0"
              variant="segmented"
              value={[period]}
              onValueChange={(values) => {
                const value = values[0];
                if (isPeriod(value)) setPeriod(value);
              }}
            >
              <Toggle value="both">{gt`Both`}</Toggle>
              <Toggle value="session">{gt`5h`}</Toggle>
              <Toggle value="weekly">{gt`Weekly`}</Toggle>
            </ToggleGroup>
            <ToggleGroup
              aria-label={gt`Usage percentage`}
              className="shrink-0"
              variant="segmented"
              value={[showUsed ? "used" : "left"]}
              onValueChange={(values) => {
                const value = values[0];
                if (value === "used" || value === "left") {
                  void updateClientSettings({ usageLimitsShowUsed: value === "used" });
                }
              }}
            >
              <Toggle value="left" aria-label={gt`Show remaining usage`}>
                {gt`Left`}
              </Toggle>
              <Toggle value="used" aria-label={gt`Show usage consumed`}>
                {gt`Used`}
              </Toggle>
            </ToggleGroup>
          </>
        ) : (
          <span className="inline-flex items-center gap-1.5 px-1 py-1">
            <GaugeIcon className="size-3.5" aria-hidden />
            {gt`Usage limits unavailable`}
          </span>
        )}
      </div>
    </div>
  );
}
