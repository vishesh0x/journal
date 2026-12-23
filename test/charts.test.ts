import { test } from "node:test";
import assert from "node:assert/strict";
import { lastTwelveMonths } from "../src/components/charts.tsx";

test("months run across the new year, count posts, and skip old, undated and scheduled ones", () => {
  const now = new Date(2026, 1, 10);
  const at = (y: number, m: number, d: number) => new Date(y, m, d, 12).toISOString();
  const months = lastTwelveMonths([at(2026, 1, 1), at(2026, 1, 2), at(2025, 11, 31), at(2025, 1, 5), at(2026, 1, 20), null], now);
  assert.equal(months.length, 12);
  assert.equal(months[0].key, "2025-2");
  assert.equal(months[11].n, 2);
  assert.equal(months[9].n, 1);
  assert.equal(months.reduce((s, m) => s + m.n, 0), 3);
});
