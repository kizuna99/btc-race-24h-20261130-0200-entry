// BTC race bot for the 20261130-0200 edition: patient slow-trend hold
// (variant C in this session's testing, after v4 and pure-hold failed).
//
// What this session measured on this edition's dev window, and why this
// version looks the way it does:
//   - The fast v4 design (EMA(60) entry gate, catastrophe-only exits)
//     bought early, never met its own exit rules, and was flattened at
//     -4.996217 USDC by the official grader. A pure-hold variant with
//     no exits at all produced the identical number, which proved the
//     loss came from the entry timing, not from the exits.
//   - This window is nearly flat overall (cbBTC +0.15% first to last
//     close) with a dip and a recovery inside it. A slower gate waits
//     for a trend that has actually established itself before paying
//     the roughly quarter-percent round trip, and a genuine trend-break
//     exit lets the bot step aside during the weak middle stretch and
//     re-enter when the trend re-forms, instead of riding every dip.
// Final rules (long-only, one position, $1,000 paper capital):
//   - Entry: close above EMA(120) and EMA(20) above EMA(120); the first
//     qualifying bar buys with 99% of the cash on hand.
//   - Exit: the close falls below EMA(120) * 0.997 (a real trend break,
//     not a wiggle), or the close falls 2.5% below the highest close
//     seen since entry (a trailing stop with room to breathe).
//   - At most four round trips, thirty bars of cooldown after an exit,
//     no new entry at or after bar 1380, slippage cap 500 bps.
// Deterministic float64 EMAs; the bot reads only what the harness
// sends it: no network, no clock, no files.

import { runBars, type OrderInput } from './vendor/makefun-bars.ts';

const SYMBOL = 'CBBTC';
const FAST_SPAN = 20;
const SLOW_SPAN = 120;
const WARMUP_BARS = SLOW_SPAN + 10;
const TREND_BREAK_FACTOR = 0.997;
const TRAIL_DROP = 0.025;
const COOLDOWN_BARS = 30;
const MAX_ROUND_TRIPS = 4;
const LAST_ENTRY_SEQ = 1380;
const CASH_FRACTION = 99n;
const SLIPPAGE_CAP_BPS = 500;

let barsSeen = 0;
let emaFast: number | null = null;
let emaSlow: number | null = null;
let peakSinceEntry: number | null = null;
let completedTrips = 0;
let seqOfLastExit = -1_000_000;
let seqOfLastBuy = -1_000_000;

function updateEma(previous: number | null, value: number, span: number): number {
  if (previous === null) return value;
  const weight = 2 / (span + 1);
  return value * weight + previous * (1 - weight);
}

await runBars({
  onBatch(state, batch) {
    let sawOurSymbol = false;
    for (const bar of batch.bars) {
      if (bar.symbol !== SYMBOL) continue;
      sawOurSymbol = true;
      barsSeen += 1;
      const closeValue = Number(bar.c);
      emaFast = updateEma(emaFast, closeValue, FAST_SPAN);
      emaSlow = updateEma(emaSlow, closeValue, SLOW_SPAN);
    }
    if (!sawOurSymbol || state.warmingUp) return [];
    if (emaFast === null || emaSlow === null || barsSeen < WARMUP_BARS) return [];

    const latestClose = state.close(SYMBOL);
    if (latestClose === null) return [];
    const closeNow = Number(latestClose);
    const seq = state.seq;

    const position = state.positions.get(SYMBOL);
    if (position !== undefined) {
      if (peakSinceEntry === null || closeNow > peakSinceEntry) {
        peakSinceEntry = closeNow;
      }
      const trendBroke = closeNow < emaSlow * TREND_BREAK_FACTOR;
      const trailHit =
        peakSinceEntry !== null && closeNow <= peakSinceEntry * (1 - TRAIL_DROP);
      if (!trendBroke && !trailHit) return [];
      completedTrips += 1;
      seqOfLastExit = seq;
      peakSinceEntry = null;
      const orders: OrderInput[] = [
        { side: 'sell', symbol: SYMBOL, qty: position.qty, max_slippage_bps: SLIPPAGE_CAP_BPS },
      ];
      return orders;
    }

    peakSinceEntry = null;
    if (seq >= LAST_ENTRY_SEQ || completedTrips >= MAX_ROUND_TRIPS) return [];
    if (seq - seqOfLastExit < COOLDOWN_BARS) return [];
    if (seq - seqOfLastBuy < 3) return [];

    const slowTrendAgrees = closeNow > emaSlow && emaFast > emaSlow;
    if (!slowTrendAgrees) return [];

    const notional = (state.cash * CASH_FRACTION) / 100n;
    if (notional < BigInt(state.hello.fees.min_notional_quote_units)) return [];
    seqOfLastBuy = seq;
    return [
      { side: 'buy', symbol: SYMBOL, notional_quote_units: notional, max_slippage_bps: SLIPPAGE_CAP_BPS },
    ];
  },
});
