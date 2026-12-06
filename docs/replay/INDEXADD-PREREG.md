# INDEXADD: do stocks added to NSE's broad indices gain between the announcement and the effective date? India only. Registered 6 Dec 2026, before the run
Paper only; not financial advice. Second cell of the index-change idea (C-284 was the deletion cell and failed). Source (not evidence): the 6 Dec 2026 research run; index funds must buy additions at the close before the effective date, and published studies find a positive run between announcement and effective date. Desk reason: a short, public, calendar-driven window with no intraday fill needed.

## Data
Same frozen list as C-284 (data/india/index-changes.json, 17 reviews, Feb 2018 to Feb 2026; Mar 2019, pre-2018 and Aug 2026 missing; Aug 2021 from a third-party copy). Same harness and price store.

## Event definition (mechanical)
An addition event is a symbol in an "included" list (Nifty 50, Next 50 or Midcap 150) with:
1. Drop it if the same release lists it as excluded from a higher tier (a demotion, not an addition). Drop corporate-action and reconstruction names (YESBANK 2020; and any added through a merger or demerger named in the release notes).
2. One event per symbol per release; tier = highest tier it was added to (N50, N2, MID). Tier is information only.
3. At least 260 sessions of price history before the entry date (drops new listings); entry liquidity as C-284 (20-session average traded value >= Rs 2 crore, raw close >= Rs 20).

## Rule (one run, no tuning)
- Entry: close of the first session strictly after the announcement date (NSE publishes after the close; entering on the announcement date's close would be lookahead).
- Exit: close of the last session before the effective date (the file's closeOf date), when index funds trade. Events where that exit is not at least 5 sessions after entry are dropped and counted.
- Return: close-to-close adjusted return minus 1.3% round trip (conservative; a delivery round trip).
- Benchmarks over the same dates: (a) Nifty 500; (b) equal-weight average return of all names liquid at entry (control).
- Abnormal = net return minus benchmark.

## Reported
n and drop counts, mean and median net, mean abnormal against (a) and (b), event t, review-clustered t, share positive, halves (effective before 2022 / from 2022), by tier, by review, mean ex best 2, mean holding sessions, and (information only) the average return from the announcement-date close to the entry close, i.e. what the announcement jump leaves behind.

## Bar (all must hold)
1. Mean abnormal against Nifty 500 > 0 with event t > 2.
2. Review-clustered t > 1.65.
3. Mean abnormal > 0 in both halves.
4. Mean abnormal against the equal-weight liquid control > 0.
5. Mean ex best 2 > 0.

## Pass means
A candidate for a registered calendar sleeve (buy additions the session after each semi-annual announcement, sell the close before the effective date; five or six short windows a year, mostly cash otherwise). Nothing is built from this run.

## Not tested
Selling short deletions (not possible in the cash book); holding past the effective date; Nifty Next 50 or Midcap 150 additions that follow a mid-cycle replacement; the March 2019 review and pre-2018 reviews; sectoral and smallcap index changes. One run; family of 1 (one cell: the C-284 deletion cell is the other, already closed).

## Results (one run; docs/replay/INDEXADD-output.txt)
17 reviews, 190 events after dropping 91 demotions, 64 with under 260 sessions of history, 6 below the liquidity floor, 2 unmatched symbols and 1 without a price. Mean window 22.5 sessions. Net after 1.3% cost: mean -2.1%, median -2.9%; Nifty 500 over the same windows -1.5%; mean abnormal -0.6% (t -0.70); 41% of events positive; ex best 2 -1.1%. Review-clustered t -0.82, 5 of 17 reviews positive. Halves: before 2022 +0.3% (n 86), from 2022 -1.3% (n 104). Against the equal-weight liquid control +1.0% (only condition 4 holds). Gross of the 1.3% cost the cell is about -0.8%, level with the index: the announcement jump is already in the price (0.5% left on average at the entry close), and the run into the effective date is not there on this list.
Bar: conditions 1, 2, 3 and 5 fail; 4 holds. Verdict FAIL. No book.

## Disclosure
- 64 additions were dropped for short history (new listings and recent re-entries), so the cell speaks for seasoned additions only.
- Same data limits as C-284 (summarising reader, one third-party copy, missing reviews). A misread symbol adds noise.
- The 1.3% cost is conservative for a 22-session hold; at 0.4% (intraday-style) the cell would be about +0.1% abnormal, still not near t 2. Not used for the verdict.
