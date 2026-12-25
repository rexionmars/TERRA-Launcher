import { useEffect, useMemo, useState } from "react";
import { GetActivity } from "../wailsjs/go/main/App";

type Activity = Record<string, Record<string, number>>;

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
            perApp[id] = (perApp[id] ?? 0) + count;
            total += count;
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

  function countFor(iso: string) {
    return Object.values(activity?.[iso] ?? {}).reduce((sum, count) => sum + count, 0);
  }

  function titleFor(cell: Cell) {
    const count = countFor(cell.iso);
    const detail = Object.entries(activity?.[cell.iso] ?? {})
      .sort()
      .map(([id, value]) => `${appNames[id] ?? id}: ${value}`)
      .join(" · ");
    return `${dateLabel.format(cell.date)} — ${count} ${count === 1 ? "activity" : "activities"}${detail ? ` (${detail})` : ""}`;
  }

  return (
    <section className="activity-section" aria-labelledby="activity-title">
      <header className="activity-section__header">
        <h3 id="activity-title">Activity</h3>
        <p>
          Activities per day over the last year, while this account was signed in.
          A run in TERRA Earth Observation and a save in TERRA Ground Truth each
          count as one activity.
        </p>
      </header>

      <div className="activity-card">
        <div className="activity-card__head">
          <p className="activity-card__total">
            {activity === null ? "Reading activity…" : error ? "Could not read activity."
              : <><strong>{total}</strong> {total === 1 ? "activity" : "activities"} in the last year</>}
          </p>
          {activity !== null && !error && (
            <p className="activity-card__scope">
              {Object.entries(totalsByApp).sort().map(([id, count], index) => (
                <span key={id}>
                  {index > 0 && " · "}
                  {count} in {appNames[id] ?? id}
                </span>
              ))}
            </p>
          )}
        </div>

        {activity !== null && !error && (
          <>
            <div className="activity-grid">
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
                        return (
                          <span
                            key={cell.iso}
                            title={titleFor(cell)}
                            aria-label={titleFor(cell)}
                            className={`activity-grid__day activity-grid__day--${level(count)}`}
                          />
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="activity-grid__legend" aria-hidden="true">
              <span>Fewer</span>
              {levels.map((value) => (
                <span key={value} className={`activity-grid__swatch activity-grid__day--${value}`} />
              ))}
              <span>More</span>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
