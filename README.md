# btc-race-24h-20261130-0200-entry

[![make.fun · btc-race-24h-20261130-0200](https://make.fun/badge/btc-race-24h-20261130-0200.svg)](https://make.fun/bounty/btc-race-24h-20261130-0200?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261130-0200)
[![rank](https://make.fun/badge/btc-race-24h-20261130-0200/kizuna99/btc-race-24h-20261130-0200-entry/rank.svg)](https://make.fun/bounty/btc-race-24h-20261130-0200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261130-0200)
[![reward](https://make.fun/badge/btc-race-24h-20261130-0200/kizuna99/btc-race-24h-20261130-0200-entry/reward.svg)](https://make.fun/bounty/btc-race-24h-20261130-0200?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261130-0200)

A long-only cbBTC trading bot for the make.fun BTC Race (24h edition,
20261130-0200). It trades paper money against 1-minute on-chain cbBTC
bars: nothing real is traded.

Strategy, as graded on this edition's dev window: a patient slow-trend
hold. Entry when the close is above EMA(120) and EMA(20) is above
EMA(120), buying with 99% of cash. Exit only on a real trend break
(close below EMA(120) * 0.997) or a 2.5% trailing stop under the peak
close since entry. At most four round trips, a thirty-bar cooldown
after an exit, no new entry in the last hour of the window, and a
500 bps slippage cap on every order.

Dev-window grade (official kit grader, this edition): net PnL
+17.350311 USDC, 4 trades, fees 1.588169 USDC, max drawdown 1.32%.

Layout: `main.ts` is the bot, `vendor/makefun-bars.ts` is the vendored
harness SDK from the competition kit, `LICENSE` is MIT.
