import { useEffect, useMemo, useState } from "react";
import { GetActivity } from "../bindings/terra-launcher/app";

type Activity = { [date: string]: { [appId: string]: number | undefined } | undefined };

const DAY_MS = 86_400_000;
const WEEKS = 53;
const monthLabel = new Intl.DateTimeFormat("en", { month: "short" });
const dateLabel = new Intl.DateTimeFormat("en", { dateStyle: "long" });
const weekdays = ["", "Mon", "", "Wed", "", "Fri", ""];
const levels = [0, 1, 2, 3, 4];

function dayKey(date: Date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

function level(count: number) {
  if (count <= 0) return 0;
  if (count <= 1) return 1;
  if (count <= 3) return 2;
  if (count <= 6) return 3;
  return 4;
}

type Cell = { date: Date; iso: string; future: boolean };

export default function ActivityCalendar({
  accountId,
  appNames,
}: {
  accountId: string;
  appNames: Record<string, string>;
}) {
  const [activity, setActivity] = useState<Activity | null>(null);
  const [error, setError] = useState(false);
  const [selectedApp, setSelectedApp] = useState<string>("all");
  const [hoveredReadout, setHoveredReadout] = useState<string>("");

  useEffect(() => {
    let current = true;
    void GetActivity(accountId).then(
      (data) => { if (current) setActivity(data); },
      () => { if (current) setError(true); },
    );
    return () => { current = false; };
  }, [accountId]);

  const { weeks, months, total, totalsByApp } = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    // Back to the most recent Sunday, then back by the full span, so every
    // column is a whole week and the year ends on the current one.
    const end = new Date(today.getTime() + (6 - today.getDay()) * DAY_MS);
    const start = new Date(end.getTime() - (WEEKS * 7 - 1) * DAY_MS);

    const weeks: Cell[][] = [];
    const months: { col: number; label: string }[] = [];
    const perApp: Record<string, number> = {};
    let total = 0;
    let seenMonth = -1;

    for (let week = 0; week < WEEKS; week++) {
      const column: Cell[] = [];
      for (let weekday = 0; weekday < 7; weekday++) {
        const date = new Date(
          start.getFullYear(),
          start.getMonth(),
          start.getDate() + week * 7 + weekday,
        );
        const iso = dayKey(date);
        const future = date.getTime() > today.getTime();
        if (!future) {
          for (const [id, count] of Object.entries(activity?.[iso] ?? {})) {
            const value = count ?? 0;
            perApp[id] = (perApp[id] ?? 0) + value;
            total += value;
          }
        }
        column.push({ date, iso, future });
        if (weekday === 0 && date.getMonth() !== seenMonth) {
          seenMonth = date.getMonth();
          months.push({ col: week, label: monthLabel.format(date) });
        }
      }
      weeks.push(column);
    }
    return { weeks, months, total, totalsByApp: perApp };
  }, [activity]);

  const appIds = useMemo(() => Object.keys(totalsByApp).sort(), [totalsByApp]);
  const visibleTotal = selectedApp === "all" ? total : (totalsByApp[selectedApp] ?? 0);

  function countFor(iso: string) {
    const entry = activity?.[iso] ?? {};
    if (selectedApp !== "all") return entry[selectedApp] ?? 0;
    return Object.values(entry).reduce<number>((sum, count) => sum + (count ?? 0), 0);
  }

  function titleFor(cell: Cell) {
    const count = countFor(cell.iso);
    const entries = selectedApp === "all"
      ? Object.entries(activity?.[cell.iso] ?? {}).sort()
      : [];
    const detail = entries
      .map(([id, value]) => `${appNames[id] ?? id}: ${value}`)
      .join(" · ");
    return `${dateLabel.format(cell.date)} — ${count} ${count === 1 ? "activity" : "activities"}${detail ? ` (${detail})` : ""}`;
  }

  return (
    <section className="activity-section" aria-labelledby="activity-title">
      <header className="activity-section__header">
        <div>
          <h3 id="activity-title">Activity</h3>
          <p>
            Activities per day over the last year, while this account was signed in.
            A run in TERRA Earth Observation and a save in TERRA Ground Truth each
            count as one activity.
          </p>
        </div>
      </header>

      <div className="activity-card">
        {/* Macro level: Headline total + breakdown + Mid-level filter pills */}
        <div className="activity-card__head">
          <div className="activity-card__macro">
            <p className="activity-card__total">
              {activity === null ? "Reading activity…" : error ? "Could not read activity."
                : <><strong>{visibleTotal}</strong> {visibleTotal === 1 ? "activity" : "activities"} in the last year</>}
            </p>
            {activity !== null && !error && selectedApp === "all" && appIds.length > 0 && (
              <p className="activity-card__scope">
                {appIds.map((id, index) => (
                  <span key={id}>
                    {index > 0 && " · "}
                    {totalsByApp[id]} in {appNames[id] ?? id}
                  </span>
                ))}
              </p>
            )}
          </div>

          {activity !== null && !error && appIds.length > 1 && (
            <div className="activity-filter" role="tablist" aria-label="Filter activity by application">
              <button
                type="button"
                role="tab"
                aria-selected={selectedApp === "all"}
                className={selectedApp === "all" ? "activity-filter__btn activity-filter__btn--active" : "activity-filter__btn"}
                onClick={() => setSelectedApp("all")}
              >
                All
              </button>
              {appIds.map((id) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={selectedApp === id}
                  className={selectedApp === id ? "activity-filter__btn activity-filter__btn--active" : "activity-filter__btn"}
                  onClick={() => setSelectedApp(id)}
                >
                  {appNames[id] ?? id}
                </button>
              ))}
            </div>
          )}
        </div>

        {activity !== null && !error && (
          <>
            <div
              className="activity-grid"
              onMouseLeave={() => setHoveredReadout("")}
            >
              <div className="activity-grid__weekdays" aria-hidden="true">
                {weekdays.map((label, index) => (
                  <span key={index} style={{ top: `${((index + 0.5) / 7) * 100}%` }}>
                    {label}
                  </span>
                ))}
              </div>
              <div className="activity-grid__body">
                <div className="activity-grid__months" aria-hidden="true">
                  {months.map((month) => (
                    <span
                      key={`${month.col}-${month.label}`}
                      style={{ left: `${((month.col + 0.5) / WEEKS) * 100}%` }}
                    >
                      {month.label}
                    </span>
                  ))}
                </div>
                <div
                  className="activity-grid__cells"
                  style={{ gridTemplateColumns: `repeat(${WEEKS}, minmax(0, 1fr))` }}
                >
                  {weeks.map((column, index) => (
                    <div className="activity-grid__week" key={index}>
                      {column.map((cell) => {
                        if (cell.future) {
                          return <span key={cell.iso} className="activity-grid__day activity-grid__day--future" />;
                        }
                        const count = countFor(cell.iso);
                        const label = titleFor(cell);
                        return (
                          <span
                            key={cell.iso}
                            title={label}
                            aria-label={label}
                            tabIndex={count > 0 ? 0 : undefined}
                            onMouseEnter={() => setHoveredReadout(label)}
                            onFocus={() => setHoveredReadout(label)}
                            onBlur={() => setHoveredReadout("")}
                            className={`activity-grid__day activity-grid__day--${level(count)}`}
                          />
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Micro level: Objective readout + legend */}
            <div className="activity-grid__footer">
              <p className="activity-grid__readout" aria-live="polite">
                {hoveredReadout}
              </p>
              <div className="activity-grid__legend" aria-hidden="true">
                <span>Fewer</span>
                {levels.map((value) => (
                  <span key={value} className={`activity-grid__swatch activity-grid__day--${value}`} />
                ))}
                <span>More</span>
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
