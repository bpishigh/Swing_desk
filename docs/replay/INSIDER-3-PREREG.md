# INSIDER-3: inside the new-high strategies, do trades with recent promoter buying do better? — registered 1 Dec 2026, before the run
Follows INSIDER-2: promoter buying near a high adds little over any near-high stock on average (+5.0 / +1.3 points). The remaining question is whether it works as a tiebreaker among the new-high rules the live books trade. Paper only; not financial advice.
## Trades
M1, M3, M4 trades exactly as in STRATEGY-WINNERS / GROUPS-1 (signal on the close, fill next open, 35% trail, 780-session cap, 1.3% cost, 126-session re-entry gap), signals 2016-06 to 2023-11 (the PIT data starts in 2016). Tag each trade: with promoter buying (promoter / promoter-group net open-market purchase >= Rs 25 lakh disclosed in the 90 days before the signal date) or without. Outcome: net trade return minus Nifty 500 over the same dates.
## Bar (each of M1, M3, M4; halves 2016-06..2019-12 and 2020-01..2023-11)
with-buying trades n >= 100 per half; mean excess of with-buying minus without >= +5 points in both halves; ex-best-2 mean excess of with-buying > 0 in both halves; median return of with-buying >= without in both halves. A pass leads to a registered tiebreak (rank by promoter buying first when the 50 slots are short) in a forward paper book comparison, not a replacement of the live books. Pooled across M1, M3, M4 also reported.

## Results (one run; raw output docs/replay/INSIDER-3-output.txt)
Difference in mean excess, with promoter buying minus without (halves 2016-06..2019-12 / 2020-01..2023-11), and with-buying n:
- M1: +4.5 / +4.8 points (71 / 98)
- M3: +1.3 / +44.4 (51 / 103)
- M4: -10.6 / +17.4 (8 / 11)
- Pooled: +2.4 / +25.3 (130 / 212)
Verdict: all three FAIL. With-buying trades are too few in 2016-19 (71, 51, 8 against the 100 needed), the first-half differences are +4.5, +1.3 and -10.6, and with-buying ex-best-2 is negative in the first half for M1 and M3. The 2020-23 gap is large but comes from the same 2020-21 wave that drives every new-high result; 2016-19 was a poor period for all new-high rules (medians about -15% to -19%), and promoter buying did not rescue them. Not a tiebreak to build. Closed.
