# INDEXDEL: do stocks deleted from NSE's broad indices rebound over the next 120 sessions? India only. Registered 6 Dec 2026, before the run
Paper only; not financial advice. Source of the idea (not evidence): a research run of 6 Dec 2026 on untested strategies; Chhatwani and Gupta-type Indian event studies report roughly +4 to +7% abnormal return 60 to 240 days after exclusion from the Nifty indices (forced index selling at the effective date, then a rebound). Desk reason: a slow, public, calendar-driven catalyst that needs no intraday fill and is not momentum.

## Data
- Event list: data/india/index-changes.json, frozen 6 Dec 2026 before any return was read. NSE Indices press releases (Nifty 50, Next 50, Midcap 150 sections) for 17 semi-annual reviews, Feb 2018 to Feb 2026 (Aug 2021 from a third-party copy, lower reliability). Extracted through a summarising reader, so a symbol can be misread; the study counts unmatched symbols (all 355 excluded-symbol entries matched the price store when checked, before any return was read).
- Not covered: the March 2019 review (no broad-index change found), anything before 2018, the 10 Aug 2026 review (effective 30 Sep 2026, too late for a 120-session window).
- Prices: shared harness (scripts/lib/study-harness.mjs), India split- and bonus-adjusted closes 2010 to 4 Dec 2026.

## Event definition (mechanical, from the lists)
A deletion event is a symbol in an "excluded" list, with these rules applied in order:
1. Drop a Next 50 exclusion if the symbol is in the same release's Nifty 50 included list (promotion). Drop a Midcap 150 exclusion if the symbol is in the same release's Nifty 50 or Next 50 included list (promotion).
2. Drop corporate-action exclusions named in the release notes: GSKCONS, GRUH, ABB (2019 review); ADANIPOWER, HEXAWARE, JUBILANT, YESBANK (2020 reviews: delisting, scheme, reconstruction).
3. One event per symbol per release. Tier = highest tier it was excluded from (N50, then N2 = Next 50, then MID = Midcap 150).
4. Entry liquidity (house): 20-session average traded value >= Rs 2 crore and raw close >= Rs 20 at the entry date; otherwise the event is dropped and counted.
Tier is information only; the verdict uses all events pooled.

## Rule (one run, no tuning)
- Entry: close of the first session strictly after the effective date in the file (conservative: skips the effective-date close where index funds trade).
- Exit: close 120 sessions after entry. If the symbol stops trading before that, exit at its last valid close (flagged and counted). Events whose exit falls after 4 Dec 2026 are dropped as censored.
- Return: close-to-close adjusted return minus 1.3% round-trip cost.
- Benchmarks over the same dates: (a) Nifty 500 total return (price index, BSE 500 spliced before its first date); (b) equal-weight average 120-session return of all names liquid at the entry date under the same test (a control for the deleted names being smaller stocks).
- Abnormal return = net return minus benchmark.

## Reported
Events n, dropped counts (promotion, corporate action, liquidity, censored, delisted-early), mean and median net return, mean abnormal against (a) and (b), event-level t (standard error from the event sample), t clustered by review (mean abnormal per review, then t across reviews), share of events with positive abnormal return, halves (effective before 2022-01-01 and from 2022-01-01), by tier, by review, mean ex best 2.

## Bar (all must hold)
1. Mean abnormal return against Nifty 500 > 0 with event-level t > 2.
2. Review-clustered t > 1.65.
3. Mean abnormal return > 0 in both halves.
4. Mean abnormal return against the equal-weight liquid control (b) > 0.
5. Mean ex best 2 events still > 0 against (a).

## Pass means
A candidate for a registered paper book (a calendar sleeve: buy the deletions after each review, hold 120 sessions; C-159 kill line against the control). Nothing is built from this run.

## Not tested
The inclusion-anticipation cell (buy ahead of additions: needs the announcement-to-effective window, separate registration); other holding periods (120 is the only one; 60 and 240 are not run); Nifty Smallcap 250 and sectoral index changes; the March 2019 review; pre-2018 reviews. One run; family of 1.

## Results (one run; docs/replay/INDEXDEL-output.txt)
17 reviews, 256 events after dropping 77 promotions, 7 corporate actions, 14 below the liquidity floor and 1 without an entry price; none censored, none unmatched; 4 stopped trading before day 120. Net return over 120 sessions after 1.3% cost: mean +4.0%, median +2.9%. Nifty 500 over the same windows +5.8%. Mean abnormal -1.8% (t -1.17), 44.9% of events positive; against the equal-weight liquid control -4.0%; ex best 2 -2.6%. Review-clustered: mean -1.3%, t -0.43, 7 of 17 reviews positive. Halves: before 2022 -1.8% (n 106), from 2022 -1.8% (n 150). By tier (information): Nifty 50 deletions -3.0% (n 17), Next 50 +1.1% (n 75), Midcap 150 -3.1% (n 164). The result swings by review (from -20.3% in Aug 2019 to +33.0% in Feb 2020), i.e. it follows the market regime, not the deletion.
Bar: all five conditions fail. Verdict FAIL. No book.

## Disclosure
- The published +4 to +7% rebound is not reproduced on this list after costs and against the index. Deleted names are mostly Midcap 150 exits, which lag.
- The event list came through a summarising reader and one third-party copy (Aug 2021); a misread symbol would add noise, not a rebound. Mar 2019, pre-2018 and the Aug 2026 review are missing.
- Entry is the close after the effective date, so any gain captured before it (announcement to effective) is outside this cell by design.
- The inclusion-anticipation cell was not run and is not implied by this result.
