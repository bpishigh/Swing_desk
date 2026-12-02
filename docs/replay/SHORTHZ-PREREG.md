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
