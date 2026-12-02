# SHORTHZ: do short-horizon daily-bar signals (gap, overnight, pullback in a strong stock, delivery quality) leave a tradable edge after costs? India and US. Registered 2 Dec 2026, before the run
Paper only; not financial advice. Owner request 2 Dec 2026: look at algo and high-frequency claims posted online (Reddit threads, Ebitta.com). True high-frequency and intraday rules need intraday bars, which the desk does not hold, so they are not tested. This study tests only what daily open, high, low, close and delivery data can say. One run, one family of 12 cells; one false pass is expected by chance, so the by-year guard decides.

## Sources of the ideas (not evidence)
Reddit "overnight mean reversion" (stocks overreact in the day and correct overnight; 3-month backtest); Reddit "Gap-and-Go" Nifty option bot (gap direction and opening-range breakout; option prices not available here, so the spot behaviour only); Ebitta.com setups ("strong stock just turned oversold", "three lower closes in a strong stock", "strong stock dips under its lower band", "delivery 1.5x and 75% share"), which report +0.8 to +1.6 points over 10 sessions before costs against the median stock.

## Data
India: bhav files 2010 to 2026 (open, high, low, close, volume, delivery percent from 2020), split- and bonus-adjusted by the shared harness (scripts/lib/study-harness.mjs). US: Swing Desk daily store (survivors only, no opens; a fill uses the close of the fill day). All signals use data to the close of session t only.

## Universe (every cell)
Liquid on session t: 20-session average traded value >= Rs 2 crore and raw price >= Rs 20 (US: >= $2 million and price >= $5). Benchmark for every cell: the median liquid stock over the same dates (the Nifty 500 trails that median stock, and an index comparison is shown only as information).

## Cells
Gap family (India only; entry and exit on adjusted open and close):
- G1 OVERNIGHT: on session t, liquid stocks in the bottom decile of that day's open-to-close return; buy the close of t, sell the open of t+1. Excess is against the median liquid stock's close-to-open return the same night. Cost 1.3% round trip (delivery trade).
- G2a/G2b/G2c/G2d GAP: gap = open(t+1) / close(t) - 1, known at the open. Buckets: <= -3%, -3% to -1%, +1% to +3%, >= +3%. Trade open(t+1) to close(t+1), long if the bucket's mean excess is positive, short if negative (intraday short allowed in India). Excess is against the median liquid stock's open-to-close return that day. Cost 0.4% round trip (intraday).
Pullback family (India and US; signal at the close of t, fill at the next open India / next close US, hold 10 sessions and sell at the open India / close US of t+11; one trigger per stock, then a 10-session lockout):
- P1 OVERSOLD IN AN UPTREND: close above the 200-session mean, that mean above its value 20 sessions ago, and RSI(14, Wilder) below 30.
- P2 THREE LOWER CLOSES IN A STRONG STOCK: strong = close above the 200-session mean and 126-session return in the top fifth of liquid stocks that day; then four consecutive closes each below the one before (three lower closes).
- P3 BELOW LOWER BAND IN A STRONG STOCK: strong as in P2 and close below the 20-session mean minus two standard deviations of the 20 closes.
Costs: India 1.3% round trip (house standard), US 0.4%. India also shown at 0.6% as information, never for the pass.
Delivery quality (India, 2020 on, the first date the delivery column exists):
- D1: on each month's last session, group A = liquid, close above a rising 200-session mean, close within 10% of the 252-session high, 126-session return in the top 30% of liquid stocks. A_hi = mean delivery percent of the last 5 sessions (at least 4 present) >= 40, A_lo = below 40. Fill at the next open, sell the open 61 sessions later (60-session hold). Excess is against the median liquid stock over the same dates. No cost term (a comparison of two groups). One period (2020 on) only.

## Halves
2011 to 2018 and 2019 to the last complete date (D1 uses calendar years 2020 on only).

## Bar
G1, G2, P1 to P3 (each market separately): at least 300 trades per half (G2 buckets: at least 300 as well); mean excess after the cell's cost > 0 in both halves; mean excess after cost > 0 in at least 60% of calendar years with at least 30 trades (and the same sign in G2); the break-even cost (mean gross excess) is reported for every cell. D1: mean 60-session excess of A_hi minus A_lo >= +2 points, and positive in at least 60% of calendar years 2020 to 2026 (months pooled within a year).

## Pass means
A pass means a candidate for a registered forward paper book (rule, stop and costs as in C-159); nothing is built from this run. Not tested: option payoffs, intraday opening-range rules, any signal needing intraday bars. One run; family of 12.

## Results (one run; raw output docs/replay/SHORTHZ-output.txt)
India 4,203 symbols to 2 Dec 2026. The US store starts Oct 2016, so its "first half" is 2017 to 2018 only. Four of the 12 cells pass the registered bar: G2a, G2b, G2d (India gaps) and P3 US.
- G1 overnight FAILS: gross excess +0.05% / +0.09% a night against 1.3% cost (break-even 0.05% / 0.09%). The Reddit overnight-reversal claim has no edge in India.
- G2 gaps pass the bar: gap <= -3% long +2.15% / +1.51% gross (n 11,045 / 26,660); gap -3% to -1% long +0.83% / +0.78%; gap >= +3% short +1.46% / +1.00%; each positive in 16 of 16 years after 0.4% cost. Gap +1% to +3% short fails (+0.38% / +0.27% against 0.4% cost).
- P1 to P3 India FAIL at the house cost of 1.3%: gross +1.0 to +1.5 points per 10 sessions; after cost P1 +0.15% / +0.05%, P2 -0.22% / +0.18%, P3 -0.32% / +0.22%; positive in 8 of 16 years each. Information only, at 0.6% cost: P2 +0.48% / +0.88%, P3 +0.38% / +0.92%.
- P3 US passes (gross +0.59% / +0.69% against 0.4% cost, 7 of 10 years); P1 and P2 US fail. The US store is survivors-only, which flatters buying dips, so P3 US is not trusted.
- D1 delivery quality FAILS: high-delivery minus low-delivery group +1.49 points pooled (bar 2.00), positive in 5 of 7 years.
## Addendum written after the run (control, disclosed): the gap effect is the opening print
Control run once (scripts/shorthz-control.mjs, docs/replay/SHORTHZ-control-output.txt) splitting the two strongest gap buckets. Where the open was within 0.1% of that day's extreme (the low for the long side, the high for the short side; about 40% of trades): long +4.26% / +3.36%, short +3.68% / +2.88%. Where it was not: long +0.80% / +0.52%, short +0.18% / -0.17%. A market order at 9:15 does not get the opening-auction print, so the realised edge is the second set, which is about the cost for longs and nothing for shorts. The effect also holds in names above Rs 20 crore a day (long +1.70% / +1.18%) and on ordinary days, so it is not a market-wide-gap or illiquidity artifact; the entry price is the issue.
## Verdict
Registered bar: G2a, G2b, G2d and P3 US pass. Candidate for a forward book: none built. G2 cannot be tested for fills from daily bars: whether any of the gap edge is capturable depends on intraday prices in the first minutes, which the desk does not hold. India pullbacks (P1 to P3) have a real gross edge of about 1 to 1.5 points per 10 sessions that costs of 1.3% remove; at about 0.6% round trip they would be worth a forward log, which is a cost question, not a rule question. Overnight reversal, the delivery filter and the +1% to +3% gap fade are closed. Not tested: option payoffs, opening-range rules, anything needing intraday bars.
