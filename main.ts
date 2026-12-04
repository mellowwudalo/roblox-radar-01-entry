// Undervisited Radar: rank the Roblox games most likely to break out.
//
// Reads every snapshot at /input/<id>.in and writes a ranked shortlist of at
// most 10 game ids to /output/<id>.out. A game is eligible when its total
// visits are under 25,000; it breaks out when its visits reach 100,000 within
// the 30 days after the snapshot.
//
// Baseline model: for each eligible game, fit a log-linear trend to its daily
// visits, project the next 30 days of visits with the growth damped and
// capped, and rank by the projected final visit count. Only games projected
// to reach 100,000 are listed. Fully deterministic: fixed math, total-order
// sort (score, then id).

import { readdirSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

type Game = {
  id: string;
  visits: number;
  favorites: number;
  avg_session_min: number;
  days_since_release: number;
  daily_visits: number[];
};

const ELIGIBLE_MAX = 25000;
const TARGET = 100000;
const HORIZON = 30;
const MAX_PICKS = 10;

function mean(xs: number[]): number {
  let s = 0;
  for (const x of xs) s += x;
  return xs.length ? s / xs.length : 0;
}

// Projected visits 30 days after the snapshot, from the daily series.
function projectedFinal(g: Game): number {
  const d = g.daily_visits;
  const n = d.length;
  if (n === 0) return g.visits;
  // Log-linear slope over the whole window (smoothed counts).
  let sx = 0, sy = 0, sxx = 0, sxy = 0;
  for (let i = 0; i < n; i++) {
    const y = Math.log(d[i] + 1);
    sx += i; sy += y; sxx += i * i; sxy += i * y;
  }
  const denom = n * sxx - sx * sx;
  let slope = denom !== 0 ? (n * sxy - sx * sy) / denom : 0;
  if (slope > 0.12) slope = 0.12;
  if (slope < -0.05) slope = -0.05;
  // Starting rate: mean of the last 3 days.
  const r0 = mean(d.slice(Math.max(0, n - 3)));
  // Damped growth: the daily multiplier decays toward 1 over the horizon.
  let added = 0;
  let rate = r0;
  for (let t = 0; t < HORIZON; t++) {
    added += rate;
    const damp = 1 - t / HORIZON; // 1 -> 0
    rate *= Math.exp(slope * damp);
    if (rate > r0 * 8 + 50) rate = r0 * 8 + 50;
  }
  return g.visits + added;
}

function rankGames(games: Game[]): string[] {
  const scored: { id: string; score: number }[] = [];
  for (const g of games) {
    if (!(g.visits < ELIGIBLE_MAX)) continue;
    const score = projectedFinal(g);
    if (score >= TARGET) scored.push({ id: String(g.id), score });
  }
  scored.sort((a, b) => (b.score - a.score) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  return scored.slice(0, MAX_PICKS).map((s) => s.id);
}

function main(): void {
  const inDir = "/input";
  const outDir = "/output";
  mkdirSync(outDir, { recursive: true });
  for (const name of readdirSync(inDir)) {
    if (!name.endsWith(".in")) continue;
    const snapshot = JSON.parse(readFileSync(join(inDir, name), "utf8"));
    const ranked = rankGames(snapshot.games as Game[]);
    const outName = name.slice(0, -3) + ".out";
    writeFileSync(join(outDir, outName), JSON.stringify({ ranked }) + "\n");
  }
}

main();
