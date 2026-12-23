import { Link } from "react-router-dom";

type MonthCount = { key: string; label: string; year: number; n: number };

/** Posts per calendar month for the 12 months ending with `now`, oldest first. */
export function lastTwelveMonths(dates: (string | null)[], now = new Date()): MonthCount[] {
  const months = Array.from({ length: 12 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - 11 + i, 1);
    return { key: `${d.getFullYear()}-${d.getMonth()}`, label: d.toLocaleDateString("en-US", { month: "short" }), year: d.getFullYear(), n: 0 };
  });
  for (const value of dates) {
    if (!value) continue;
    const d = new Date(value);
    if (d > now) continue; // scheduled
    const month = months.find((m) => m.key === `${d.getFullYear()}-${d.getMonth()}`);
    if (month) month.n++;
  }
  return months;
}

const posts = (n: number) => `${n} ${n === 1 ? "post" : "posts"}`;

/** Twelve months of publishing. A quiet month shows as hatching, so a gap reads as a gap and not as missing data. */
export function MonthBars({ dates, title }: { dates: (string | null)[]; title: string }) {
  const months = lastTwelveMonths(dates);
  const max = Math.max(1, ...months.map((m) => m.n));
  const total = months.reduce((sum, m) => sum + m.n, 0);
  return (
    <figure className="chart">
      <figcaption className="chart-head">
        <span className="h-title">{title}</span>
        <span className="small">{posts(total)} in the last 12 months</span>
      </figcaption>
      <ol className="month-bars">
        {months.map((m) => (
          <li key={m.key} data-tip={`${m.label} ${m.year}: ${posts(m.n)}`}>
            <span className="bar-track" aria-hidden="true">
              {m.n ? (
                <span className="bar" style={{ blockSize: `${(m.n / max) * 100}%` }}>
                  <b>{m.n}</b>
                </span>
              ) : null}
            </span>
            <span className="bar-label">
              <span aria-hidden="true">{m.label}</span>
              <span className="visually-hidden">
                {m.label} {m.year}: {posts(m.n)}
              </span>
            </span>
          </li>
        ))}
      </ol>
    </figure>
  );
}

/** The most-read posts as horizontal bars, each labelled with its own count. */
export function ReadBars({ items, title }: { items: { id: string; title: string; views: number }[]; title: string }) {
  const top = items.filter((i) => i.views > 0).sort((a, b) => b.views - a.views).slice(0, 5);
  const max = Math.max(1, ...top.map((i) => i.views));
  return (
    <figure className="chart">
      <figcaption className="chart-head">
        <span className="h-title">{title}</span>
        <span className="small">Views since publishing</span>
      </figcaption>
      {top.length ? (
        <ol className="read-bars">
          {top.map((i) => (
            <li key={i.id}>
              <Link to={`/dashboard/posts/${i.id}`}>{i.title}</Link>
              <span className="num">{i.views.toLocaleString("en-US")}</span>
              <span className="read-track" aria-hidden="true">
                <span style={{ inlineSize: `${(i.views / max) * 100}%` }} />
              </span>
            </li>
          ))}
        </ol>
      ) : (
        <p className="small">Views appear here once someone reads a published post.</p>
      )}
    </figure>
  );
}
