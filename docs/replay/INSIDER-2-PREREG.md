# INSIDER-2: promoter buying near a new high, and repeat promoter buying — registered 1 Dec 2026, before the run
Both ideas come from the INSIDER-WINNERS table (6 of the top 25 winners bought near highs; four stocks appear twice), so they were chosen after seeing winners: the bar is the INSIDER bar plus a requirement to beat plain promoter buying. Paper only; not financial advice.
## Events (month-end states; same data, floor, outcomes and halves as INSIDER)
Control P1: promoter / promoter-group net open-market purchase >= Rs 25 lakh in the trailing 90 days (disclosure date), liquid at Rs 2 crore, raw price >= Rs 20.
- L1 near a new high: P1, and close within 5% of the 252-day high, and above the 200-session mean.
- L2 repeat buyer: P1, and promoter / promoter-group net open-market purchases >= Rs 10 lakh disclosed 91 to 365 days before the month-end.
## Outcomes and samples
A: 12-month excess over the same-month liquid median; C: top-quintile share; 3x within 756 sessions where available. Discovery month-ends 2016-06 to 2020-12, validation 2021-01 to 2024-11; one run, both reported side by side.
## Bar (L1, L2 each)
n >= 300 per half; median excess >= +5 points both halves; top-quintile share >= 26% both halves; ex-top-5% mean > 0; positive median in >= 6 of 9 entry years; and median excess at least 3 points above P1's in the same half (it must add to plain promoter buying). Pass leads to a forward paper book flagged "chosen after seeing winners"; fail closes it.

## Results (one run; the first launch printed zero stock-months because of a leftover floor setting in the copied script, fixed and rerun with the same rules; raw output docs/replay/INSIDER-2-output.txt)
Median 12-month excess (discovery / validation), n:
- P1 control: +5.6% / +2.5% (2,228 / 2,001)
- L1 promoter buying near a new high: +10.9% / +5.9% (397 / 429); top-quintile share 27.2% / 26.6%; ex-top-5% +10.0% / +13.1%; positive in 9 of 9 years (2020 +16%, the smallest crash dependence of any insider variant); 3x rate 15.4% / 28.4%. PASS on the registered bar (margin over P1: +5.3 and +3.4 points; the validation margin is close to the 3-point line).
- L2 repeat buyer: +8.4% / +2.5% (1,338 / 1,139): FAIL (validation median below +5; adds nothing over P1 in validation).
Caveats before calling L1 a finding: it was chosen after seeing the winners; the 3x rate in discovery is below the base rate (it finds steady outperformers, not multibaggers); and near-highs stocks already do well in India (M1-M4 rules), so the promoter buying may add nothing beyond the new-high effect. The control below tests the last point.

## Addendum 1 (1 Dec 2026), registered before the run: is L1 just the new-high effect?
Control N1: liquid stock-months (Rs 2 crore, raw price >= Rs 20) with close within 5% of the 252-day high and above the 200-session mean, and no promoter net purchase >= Rs 25 lakh in the trailing 90 days. Same months, same outcomes, same halves, one run. Reading rule: if N1's median excess is within 3 points of L1's in either half (that is, L1 minus N1 < 3 points), the promoter buying adds nothing beyond the price condition and L1 is closed as "new-high effect"; if L1 beats N1 by >= 3 points in both halves, L1 stands as a pass and goes to a forward paper book flagged "chosen after seeing winners". Reported: N1 n, median, top-quintile share, 3x rate.

### Addendum 1 result (one run; docs/replay/INSIDER-2-control-output.txt)
N1 (near high, above 200-day mean, no promoter buying): discovery n 6,251, median excess +5.9%, top-quintile 23.8%, 3x 11.5%; validation n 11,684, median +4.6%, top-quintile 21.8%, 3x 24.3%. L1 minus N1: +5.0 points (discovery), +1.3 points (validation). Under the registered reading rule (needs >= 3 in both halves) L1 is CLOSED as the new-high effect: promoter buying near a high adds about 1 to 5 points over any stock near a high, and in validation almost nothing. L1 does not go to a book. (The near-high stocks themselves are what the live M3 / M4 books already trade.)
