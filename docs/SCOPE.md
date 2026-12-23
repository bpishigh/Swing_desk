# Repo Desk: scope of work and checks

Status as at 30 Oct 2026 (sections A to I were written on 11 to 14 Oct and carry later "built" notes; section J lists what the 21 Oct audit found not built, with each item's status updated to 30 Oct; section K lists the decision gaps; section L, added 8 Nov 2026, is the strategy build programme; section L5, added 6 Dec 2026 and brought forward on 20 Dec 2026, gives its status). The Claude Desk (artifact and its three scheduled tasks) is untouched and its scheduled tasks have been paused since 17 Oct; the comparison tab was removed from the dashboard that day.

## Done
- India index, whole-market stock store, NSE circular reading, corporate-action resolver, scheduled through the tick.
- US daily feed (Tiingo, Nasdaq backup), weekly screen, S&P 500 breadth; India Nifty 500 breadth; regime engine run with phone alerts for both markets.
- Phone alert path confirmed (11 Oct).
- Lean tick, daily Actions-minutes estimate (60/80/95% alerts, switched off 30 Oct 2026: the repository is public, so there is no monthly cap; the estimate is still recorded), CI skips data-only pushes.
- Four cron-job.org jobs created and job A test-run (204). Old `source-test` jobs stay until one real evening (Mon 12 Oct) is confirmed.
- Dashboard v1 (`site/index.html`, data from `scripts/build-site.mjs`, rebuilt by the tick): Market, Screens, Data health, Claude Desk comparison (removed 17 Oct). Hosted as a Cloudflare Worker behind Access.
- Comparison tool (`src/ops/compare.ts`, `scripts/compare.mjs`). First real comparison not run yet.
- Portfolio manager design v3: `docs/PORTFOLIO_MANAGER_DESIGN.md` (11 Oct: first look at the owner's broker exports worked; charges model, rule-inferred owner, account and book, selectable allocation engine; v3 adds the objective, performance and decision log, a Keep verdict and book state machine, FIFO tax lots with itemised charges, the holdings-snapshot gate, clubbing and harvesting rules; awaiting the owner's answers in its section 14).

## Owner actions (cron-job.org; the repo cannot do these)
1. Create four jobs that POST `workflow_dispatch` (same URL pattern, token and body as today) to `.../actions/workflows/tick.yml/dispatches`, all at minutes 7 and 37 (UTC):
   - A: hours 13-17, Mon-Fri (India evening, 19:07-23:07 IST)
   - B: hours 21-23, Mon-Fri (US evening, covers summer and winter time)
   - C: hours 0-4, Tue-Sat (US late, India morning catch-up, Saturday screen start)
   - D: hours 5-7, Saturday (Saturday screen retries)
2. Pause (do not delete) the three old jobs that call `source-test.yml` once the new ones have run one evening.
3. Turn on failure emails for every job (auto-disable happens after 25 failures in a row, e.g. an expired token).
4. Check GitHub > Settings > Notifications: Actions failure and usage emails go to an address that is read.
4a. Portfolio page redesign (14 Oct, built after the owner's review of the first version): switcher for household, person and account with type-to-create; Owner field so tax and the exemption combine per PAN; periods (since start, each FY, last 12 months); verdict line, tiles, chart against the same deposits in Nifty 50, Large cap, Midcap 150, Smallcap 250 and Nifty 500 (index funds as stand-ins, history from mfapi.in in the browser); momentum label; tabs for Holdings, Tax, Income, Data. Status 30 Oct 2026: items (d), (e) and (f) are built (see B, D and E below); (a) to (c) were done 14 Oct. Original list: (a) done 14 Oct: price history backfilled Apr 2021 to Oct 2025 and the page sped up (about 3x faster per account, one compute pass, parallel downloads); (b) done 14 Oct: confirm, type a price, or reject estimated items, saved with the account; (c) done 14 Oct: delete or rename an account; (d) holding verdicts (Keep, Promote, Harvest, Exit, Trim and the fund verdicts) from the design doc sections 4 and 9, which need the 200 SMA, swing low and relative-strength rank per held stock; (e) nightly refresh that flags changes in the Swing Desk morning view; (f) a segment tag per holding so each is judged against its own index; (g) closed (household-specific detail kept in the private repository). Full list in "Portfolio Manager: complete scope" below.
5. DONE 20 Oct (owner): the GitHub token used by cron-job.org was set with no expiry, so nothing to renew.

## Status
- 11 Oct 2026: four tick jobs (A-D) created in cron-job.org and test-run (204). Old `source-test` jobs still running until one real evening is confirmed.

- 11 Oct 2026: first real comparison run for Fri 9 Oct (`data/compare/2026-10-09.json`, `latest.json`). India 88 of 106 fields match, US 76 of 81. Differences, with cause:
  - India, 6 sector indices (Capital Markets, Consumer Durables, Healthcare, Infrastructure, Media, PSE): the Claude Desk's 9 Oct closes equal the 8 Oct closes exactly, so it carried yesterday's values; the Repo Desk has the 9 Oct close from the NSE file. The 1-month and 3-month return gaps for the same six follow from that. Repo Desk is right.
  - US, XLC, XLF, XLRE 200 SMA (0.5 to 1.6% higher in the Repo Desk): the Claude Desk used stale TipRanks values (dividend-adjusted, stamps 6-7 Oct). Known gap, no action.
  - Missing, not different: India Nifty 50 volume and both breadth figures (the Claude Desk had no 9 Oct volume or typed breadth on that day, per its own flag), and US VIX (not in the Claude Desk's US tracker). Repo breadth: India 17.8, US 34.4.
  - Matching: Nifty 50 and Nifty 500 closes and SMAs (200 SMA within 0.03%), India VIX 14.36 vs 14.38, SPY and QQQ closes and SMAs, SPY volume within 1%, all other sector fields.

## Checks after each change (so it cannot fall apart quietly)
- After repointing cron-job.org: the next evening, confirm one `tick` run per slot, `india-nightly`/`india-stocks` start from 19:07 IST, `us-nightly` and `us-breadth` after the US close. Then remove the dispatch steps from `source-test.yml` (it becomes a manual probe).
- Week 1 of live running: read `data/ops/usage.json`. Historical (written while the repository was private): target projected month-end below 1,400 of 2,000, and if above 70% trim windows or move orchestration out of Actions. Since the repository became public (owner, 30 Oct 2026) there is no cap, so the figure is only watched for a workflow that suddenly uses far more than usual (30 Oct: about 2,800 used, projected 2,893, with `ci` 690 and `source-test` 504 the largest).
- Before 10 Mar 2028: GitHub has marked REST API version 2022-11-28 deprecated (sunset 10 Mar 2028). Update the `X-GitHub-Api-Version` header in cron-job.org and in `scripts/dispatch-*.mjs`.
- 1 Nov 2026 (US clocks go back): the US data start moves from 21:30 to 22:30 UTC. Windows B and C already cover it. Check that evening that the US day is written and the alert time is still late enough.
- First Saturday (17 Oct): `us-screen` starts by itself; compare with the Claude Desk's screen the same morning.
- Every morning of the parallel run: compare India and US closes, SMAs, regime colour and breadth with the Claude Desk. Differences get a line here, with cause.

## Small gaps (build after the comparison window)
- `skip` flag for India: TESTED 20 Oct (C-72), failed; not built. India keeps counting every day, as the US does. DONE 20 Oct (C-73, owner approved): the rules text now says no day is skipped in either market (R-2026.10.9).
- Nifty 50 volume basis (NSE shares vs Investing.com): DROPPED 20 Oct (owner): the desk uses NSE data alone and the old Claude Desk is paused.
- DONE 20 Oct (C-71): the Breadth rule in Engine Rules now states the definition the code uses. The India gap on 29 Sep (typed scan 18, ours 20.2) was not traced.
- 2027 calendars for India and US: the file itself cannot be written until NSE and NYSE publish their 2027 lists (autumn). DONE 20 Oct: every script now reads all `data/calendar/markets-<year>.json` files through `src/engine/calendar-files.ts` (before, about a dozen scripts named markets-2026.json, so holidays after 1 Jan 2027 would have counted as sessions), and the tick alerts by Telegram, once a day, from 1 Dec if the next year's file is missing (`scripts/calendar-check.mjs`).
- DCMSRIND: a primary record (company letter to NSE, 3 Feb 2026) is in data/rules/demergers-pending.json, and C-50 handles demergers from the price fall. Remaining: confirm with the 1 Nov demerger notice check that DCMSRIND averages are no longer blank.
- DONE 20 Oct (C-71): screen volume basis documented in the change log; no change.
- DONE 20 Oct: the one-off probe scripts are in `probes/` and their manual workflows are removed (probe-circ stays).

## Separate design (owner: "we relook and build this separately")
- Trades: where stored (private store / pasted per session / stay on the Claude Desk), the exit-rule alerts, new and existing holdings, US data for stocks in the trade book. The rules code exists and is tested (`src/engine/*`); storage, nightly runner and interface do not.
- The app: still the Claude Desk artifact. Needs to read the repo data (or be rebuilt) before the Claude Desk can be wound down.

## Portfolio Manager: complete scope (as at 14 Oct 2026)
Authority: `docs/PORTFOLIO_MANAGER_DESIGN.md` and the Engine Rules. No threshold below is new; every number comes from those, or is marked "owner to set". Sizes: S under a session, M about one, L several.

### A. Built and live
Upload and parse in the browser (Groww, Zerodha, auto-detect); save through the Access-protected function; ledger with FIFO lots and itemised charges; corporate actions and the break resolver; per-person tax view; dividends computed from public data; XIRR; daily valuation series; account switcher with type-to-create, owner, rename, delete; periods (since start, each FY, last 12 months); comparison with Nifty 50, Large cap, Midcap 150, Smallcap 250, Nifty 500; momentum label; Holdings, Tax, Income, Data tabs; confirm / price / reject for estimated items; price history from Apr 2021; speed work.

### B. Phase 2: holding verdicts for direct stocks (design section 4)
Built 14 Oct: B1 (Exit and Keep on the 200 SMA and the computed pivot swing low), B5 (verdict log kept with each account, written when a verdict changes), B6 (Verdict and Cap columns with a filter, a "What to do" card on the Overview, a log table on the Data tab) and E (Large/Mid/Small tag from the Nifty 100, Midcap 150 and Smallcap 250 lists; the weekly list fetch runs inside the nightly India workflow, so the tag shows a dash until its first run). The Swing Desk shortlist saving, not possible on 14 Oct, is done: each night's shortlist with trigger and limit levels has been saved since 16 Oct 2026 (`data/india/shortlist/<date>.json` with `index.json`), and the Promote label reads it. Index ETFs now go to Long-term (owner, 14 Oct), as in the design (section 3, rule 2).
Built 15 Oct: price adjustment for splits, bonuses (combined when announced together), cash dividends of 5% of price or more, and rights issues (src/pm/verdict.ts adjustSeries; stored-price check for splits and bonuses; 23 stocks stay blocked, mostly demergers). Context display (reviewer's step 1, no rule change): click a stock on the Holdings tab for 50 and 200 day distance, 3-month return, return against the Nifty 500, relative-strength rank, average traded value, position as a share of a day's trading, delivery %, NSE series, value at risk to the exit level and weight; the Overview card shows the market regime. Built nightly into site/pm-data/context.json by scripts/build-pm-site.mjs from the bhav files (src/pm/context.ts). Industry fills in after the first nightly segments fetch. Also built 15 Oct: demerger adjustment where a cost apportionment is typed in data/rules/demergers.json and the stored ex-date move agrees (some unblocked or adjusted; one stays blocked because its typed 13.4% does not match a 42% fall; the other demergers need typed records, which means the company filings, not guesses); a re-entry candidate tag for Exit stocks (relative strength top quarter and more volume on up days than down days; display only, untested, Engine Rules C-45); and a "How firm" line per verdict from the replay track record (data/replay/track-record.json, C-46). Not built: results-date flag (no results calendar is stored), price band (not in the bhav files), and sector trend (the stock-to-sector map is the industry column, which covers Nifty 500 stocks only).
Order of evaluation: Exit, Promote, Harvest, Trim, Keep. Sale-after date is a modifier.
1. **Exit and Keep (S to M).** Exit test from `src/engine/legacy.ts` (close below 200 SMA or last major swing low). Needs a swing-low per held stock; the stock store already has close and SMA200. No tax input needed.
2. **Relative-strength rank against Nifty 500 and the ten-name target (M).** Needed for Trim and for choosing which ten are Keep. Includes the 2-consecutive-weekly-ranks rule and at most two Trims a month.
3. **Promote to Swing (M).** Needs the nightly screen result for held names, and promote-with-trim sizing from the oldest lots.
4. **Harvest and sale-after date (M).** Needs the tax view (built) plus the loss-haircut and margin settings. Switched on only for listed equity, as the design says.
5. **Decision log (M).** Every verdict stored with date, rule, price, tax figures, and the 3, 6, 12 month follow-up. Scoring rule per verdict type pre-registered first.
6. **Verdict column, reasons, and a "what to do" list on the Overview (S).**
Owner to set before first verdict: the sale-after margin, loss haircut (design starts at 50%), the pre-registered scoring rules.

### C. Phase 3: fund verdicts and shortlist (design section 9.1)
1. AMFI adapters: category, expense ratio, assets (M to L; sources are public but need a monthly job).
2. Benchmark total-return series and fund-to-benchmark map per category (M).
3. Category-average job from every scheme's NAV history (M).
4. Scores for active funds, index funds and ETFs, sector funds on the stock lens (M).
5. Back-test, which gates everything: no fund verdict shows until it has run; if it fails, Replace stays off (M).
6. Verdicts Exit / Replace / Watch / Keep with persistence rule, and the fund shortlist (M).
Owner to review: score weights, gates, persistence length, margins (design section 14, item 9).

### D. Nightly refresh and alerts (S to M)
Built (30 Oct 2026 check): `scripts/holding-alerts.mjs` runs nightly, writes the "Your holdings: what changed" summary for the desk's front page (`src/pm/morning.ts`, served by `GET /api/portfolio?view=morning`, STATUS 20 Oct) and sends one Telegram message when a holding newly turns Exit. Original text: scheduled job that recomputes verdicts and writes "what changed" to the Swing Desk morning view; phone alert on an Exit.

### E. Segment tag per holding (S to M)
Each holding judged against its own index (large, mid, small), not only Nifty 50. Uses the same five index series already loaded.

### F. Phase 4: reconciliation and data quality (S each, optional)
Holdings or P&L statement to remove the "unverified" label; IPO price confirmations (household-specific detail kept in the private repository); parent cost records still marked NEEDS RECORD; funds-only value series before the stored-price start; check realised gains per FY against filed returns.

### G. Phases 5 to 7: allocation, rebalancing, two swing pools (L)
**Phases 5 and 6 built 20 Oct** (allocation engine, class mapping, Allocation tab, two tests; rebalancing and new-money sizing). Preset values approved by the owner 20 Oct. Phase 6 gaps: exit loads, the quarterly cap per class, slab-rate tax, sales triggered by fund Exit or Replace verdicts. Phase 7 built 20 Oct (swing capital per account, household checks, routing card, tonight's orders sized and routed by account with the binding constraint). Phase 6 gaps closed 20 Oct except: fund Replace/Exit sale triggers are built but off until the fund-score back-test runs; exit loads need typed records. Allocation is now per account (own capital, profile, horizon) with a household roll-up (20 Oct).
Allocation engine with the selectable inputs and its two tests; drift bands; rebalancing suggestions and new-money sizing; two-pool Swing rules and routing. Preset weights, caps and bands are owner-reviewed (design section 14, item 5).

### H. Phase 8 and 9 (L)
Phase 3 partly built 22 Oct 2026 (Engine Rules C-81): fund verdicts Keep, Watch and the sector-fund Exit are live; the back-test ran and Replace is OFF (Strong band did not beat its category median reliably, 5 of 10 years). Fund picks inside each asset class are built (C-87, amended C-89: one pick per category or index from the Strong or Average band, used by the new-money and rebalancing plan; `src/pm/fundshortlist.ts`). Still open in phase 3: structural Exit for active funds (needs the manager and AUM log, about Oct 2027), The design's "top 3 by score" list is not being built: owner decision 30 Oct 2026, the single pick per group (C-87) is enough to decide what to buy; showing three near-equal alternatives beside the pick can be added later if wanted. Index funds and ETFs got their back-test in C-110 (passed; Keep or Watch, Replace off).

Phase 8 (fund overlap and look-through) built 21 Oct 2026 (Engine Rules C-78); phase 9 built 30 Oct 2026 (Engine Rules C-111, plumbing, no rule change). Fund overlap and look-through are C-78. Phase 9 folds the ledger into the nightly shortlist: `scripts/sized-shortlist.mjs` (in the `india-stocks` workflow, after the scan and shortlist save) runs the saved accounts through the same pipeline and the same sizing as the Portfolio page (`src/pm/orderinputs.ts`) and writes `portfolio/book/shortlist-sized-latest.json` in the private repo; the Scans tab (India) shows it behind Cloudflare Access (`/api/portfolio?view=sized`). The public shortlist files are untouched. An account whose last save is older than `swingPools.ledgerMaxAgeDays` (35: the owner uploads monthly) is shown unsized with a banner. One Telegram message a night lists what was placed and what was not (owner asked, 30 Oct 2026).

### I. Housekeeping
Nightly US job check; India screener NSE daily-file loader; 1 Nov DST change; Actions minutes (no cap while the repository is public; watch for a runaway workflow only).

### Suggested order
B1 (Exit and Keep) -> B2 -> B5 and B6 -> B3 -> B4 -> D -> E -> C -> F alongside -> G -> H. The Swing Desk shortlist saving (H prerequisite) was done on 16 Oct 2026.

## Sustainability rules
- Every job is safe to run twice (idempotent) and should stay lean. There is no minutes budget while the repository is public (owner, 30 Oct 2026); public repositories still have GitHub's concurrency and 6-hour job limits.
- Every job reports its own staleness; the tick alerts when a day is missing.
- Orchestration stays small and pure (`src/ingest/*-plan.ts`) so it can move out of Actions if the budget demands it (a free Cloudflare Worker is the option; not needed unless usage stays above 70%).
- A rule or number change is made in one commit, logged here, and compared against the Claude Desk before it is relied on.
- Actions minutes: no monthly cap while the repository is public (owner, 30 Oct 2026), so runs do not stop at 2,000 and the 60/80/95% alerts are off (`BUDGET_MIN` is null in `src/ops/usage.ts`; set a number there to switch them back on). If the repository goes private again, the free allowance is 2,000 a month: set `BUDGET_MIN` back to 2000 and the fallback is to cut windows, or to move to a paid plan.

## Order
1. Owner repoints cron-job.org (above). 2. A few nights of side-by-side comparison. 3. Small gaps that change numbers. 4. Trades design. 5. App. 6. Claude Desk wind-down (needs the owner's go-ahead).

## Next session starts here
(Historical block from 13 Oct. Superseded by the Pending scope of work in STATUS.md; items 1, 3, 5 and 6 are done, Cloudflare Access is confirmed by the owner, 20 Oct.)
Status at 13 Oct: Portfolio Manager phase 1 is built and on the dashboard (Portfolio tab: upload, per-account and household views, short/long/total gains by year, dividends, XIRR with unrealised, books, value-over-time chart). US all-stock back-fill is complete (499 days) with a nightly job; NSE corporate-action history (2019 onward), the AMFI fund list and the rules files are in the repo; the Data store tab shows coverage.
1. Check the nightly US job picked up 12 and 13 Oct (the "refused" bug for recent days was fixed on 13 Oct).
2. Swing Desk: save the nightly shortlist with trigger and limit levels (starts the forward-test log and fills the Swing book). Done: saved nightly since 16 Oct 2026 (`data/india/shortlist/`).
3. India screener: NSE daily-file loader (the archive is reachable); India is the decision test.
4. Portfolio Manager open items: some IPO prices stay "unconfirmed" until a holdings or P&L statement is uploaded; some demerger cost splits are secondary-sourced (company PDFs unreachable from here); other parents listed as "NEEDS RECORD" in the feed affect parent cost basis only; holdings/P&L check (optional); fund NAV history in the chart is opt-in (calls mfapi.in from the browser).
5. Morning: read the Claude Desk's stored numbers, build the snapshot, run `scripts/compare.mjs --claude=<snapshot>`, commit `data/compare/latest.json`.
6. Hosting: DONE. The dashboard is already deployed on Cloudflare (Workers static assets, wrangler.jsonc) behind Cloudflare Access, with the Portfolio save route (worker.ts, steps in docs/PORTFOLIO_SAVE_SETUP.md). Owner to confirm the checklist in that file (token, five settings, Access covering workers.dev and previews, 401 when signed out). 
7. Checks: Actions minutes (no cap since the repository became public; the old target was below 1,400 of 2,000), 17 Oct first automatic US screen, 1 Nov DST change.

## Demergers without a typed record (C-50, proposed 15 Oct 2026)
The filing's cost share is the tax split of a purchase price, not the market's split, and often differs from the ex-date price fall (Allcargo, Veranda, DCM Shriram, Shankara). So a demerger with no usable typed record is now handled from the prices: a one-day fall of 15% or more is taken as the demerger and the earlier closes are scaled by the observed ratio ("adjusted from price"); a smaller fall drops the closes before the ex-date and the stock is treated like a recent listing. Typed records that pass the price check still win. Blocked-by-corporate-action stocks fell from 22 to 6 (the rest are bonus or NCRPS schemes). Status Proposed; criterion 2 (method check against typed records) could not be evaluated. Pending filing figures are kept in data/rules/demergers-pending.json for reference.

## US whole-market scan (C-20a, built 16 Oct 2026)
Nightly step in us-grouped-nightly runs scripts/us-scan.mjs and writes data/us/scan/<date>.json, latest.json and state.json (hysteresis: in after one night, out after two failing nights). All numbers live in src/ingest/us-scan-settings.ts (US-SCAN-1). No rule changes (those are C-20b). Open: SIC back-fill (backfill-us-sic.yml) needs a real contact in the SEC_UA secret, since SEC returns 403 for an undeclared User-Agent; until then the group step shortlists nothing and the scan note says "No SIC file". Composite weights and the special-dividend threshold await sign-off. Actions minutes were projected at 2,298 of 2,000 on 16 Oct, when the repository was private; with it public there is no cap (30 Oct: projected 2,893, not a problem).

## source-test retired as a scheduler (16 Oct 2026)
Old cron-job.org jobs calling source-test.yml paused by the owner on 16 Oct. The dispatch steps (India nightly start, US start) are removed from source-test.yml; tick.yml already runs dispatch-nightly.mjs and dispatch-us.mjs. source-test is now a manual probe. It was the largest Actions-minutes item (about 451 min a month). Check data/ops/usage.json in a week. 30 Oct 2026: `source-test` still shows about 504 minutes this month although its scheduler steps were removed; worth finding what still runs it, as a waste check only.

## Backtester module and India history (planned 17 Oct 2026, from the external review)
**Status 20 Oct 2026: partly built.** Built: as-of data view (`src/backtest/india-asof.ts`), shared India loader (`india-loader.ts`), live-exit simulator (`desk-sim.ts`), run manifest with attempt counts and the holdout gate (`manifest.ts`, `scripts/backtest-manifest.mjs`, `docs/backtests/README.md`), first registered run C-70. Standard report built 31 Oct 2026 (`src/backtest/report.ts`, C-117: pick quality at 20, 60 and 120 sessions, bootstrap intervals, year, regime and group splits, ex-top-group figure, sensitivity peak check, caveats incl. the US survivor label; not yet wired to a run). Still to build: the full funnel with trigger fills in the report, the 2010 to 2019 history and the whole-universe corporate-action back-fill (after 1 Nov), and a US loader on the same footing. Original plan follows.

Not built (original text, kept): One implementation, not a third replay script: the backtester calls the same rule functions the engine runs live, through an as-of data view (prices, corporate actions, universe and regime light as known on each night). A run manifest is committed before every run (parameters, data snapshot, date ranges, pass criterion) and results are appended to it, so every attempt is counted. Fit and holdout windows are locked in the manifest; holdout results are computed but hidden until a logged reveal, one per registered hypothesis. Standard outputs on every run: pick quality at 20, 60 and 120 sessions, the full funnel with tiered costs and trigger fills, bootstrap intervals, regime and group splits, the ex-top-group figure, a sensitivity curve for each named parameter, and the survivorship and adjustment caveats. Exploration runs are allowed and labelled; a parameter taken from a sweep carries the sweep size. Uses: pre-registered tests and plateau checks, never a search for the best number. Prerequisite is data, not code: the NSE archive load back to 2020 and the whole-universe corporate-action back-fill. Build them together, data first. First tests: the current funnel against the simple 12-1 momentum baseline, and the holding-period curve (20, 60, 120 sessions), criterion written first.

**Probe, 31 Oct 2026 (history before 2020).** India: NSE's old-format daily file (`cmDDMONYYYYbhav.csv.zip`, columns SYMBOL, SERIES, OPEN, HIGH, LOW, CLOSE, LAST, PREVCLOSE, TOTTRDQTY, TOTTRDVAL, TIMESTAMP, TOTALTRADES, ISIN; no delivery share) answered 200 from the runner for every session date tried between 2010 and 31 Dec 2019 (about 1,400 to 1,950 rows a day) and 404 on a holiday; the new-format file starts at the end of 2019. Loading 2010 to 2019 is therefore possible: about 2,500 sessions, roughly 80 MB more in git (the 2020 to 2025 load is 70 MB). Not yet checked: NSE's corporate-action list for 2010 to 2018 (prices are unadjusted, so splits and bonuses must be back-filled first). US: `data/us/hist` holds 2,279 symbols from 16 Oct 2016, and all 2,279 are still trading, so US history has survivorship bias (no delisted names); no free source with delisted tickers has been found. Result file: `data/probe-india-oldbhav.json`.

## Multiple scan strategies (owner request, logged 20 Oct 2026; not started)
Today each market has one scan (IND-SCAN-1 and US-SCAN-1: relative strength, then trend and setup geometry). The request is several scan strategies side by side. Proposed shape, for the owner to confirm before building: a strategy registry in which each strategy is one named, frozen settings file with its own pre-registration; each runs nightly on the same data and logs its picks, so every strategy gets its own forward record and its own paper stream; the Scans tab shows one list per strategy with the strategy name on each row; any strategy is tested through the backtester manifest (same costs, same windows, holdout rules) before it is shown as anything but "unproven". Candidates already evidenced in this repo: the funnel (IND-SCAN-1), plain 12-1 momentum (C-54 baseline), momentum inside desk geometry (C-66), earnings run-up and reaction (C-59 to C-62, forward test C-61). New ideas are added only with a written hypothesis. Open question for the owner: which strategies, or whether the four above are the starting set.

## Known item: stop rules against a very volatile universe (17 Oct 2026)
US candidates have a median ATR14 of 5% of price, so a 1.5 ATR stop is about 7.6% and every percentage cap of 6 to 8% fails. The India engine uses the same 1.5 ATR floor and chart-level stops; expect the same tension when the India scan is built (C-53 measures it in the US first).

**India price history loaded (17 Oct 2026).** `data/india/bhav-hist/` holds NSE's daily all-stock files for 1 Jan 2020 to 16 Oct 2025 (1,439 sessions, gzipped, 70 MB), same row shape as `data/india/bhav/`, which continues from 17 Oct 2025. Loaded by `scripts/backfill-india-bhav.mjs` (workflow `backfill-india-bhav`, resumable). Delisted stocks are included as listed on each day. Still to do before the backtester: an as-of adjusted-price view that applies `corp-actions-history.json` only up to each night, and a check of that history for 2020 to 2022 completeness.


### J. Pending scope of work (from the 21 Oct 2026 audit; the owner asked for these to be recorded)
Promised in docs/PORTFOLIO_MANAGER_DESIGN.md and not built on 21 Oct. Status of each item was updated on 30 Oct 2026 against the code: most items have since been built in whole or in part, and what is still open is stated in each item.
1. **Stock verdicts beyond Exit and Keep:** Trim built 27 Oct 2026 (`src/pm/trim.ts`: top ten by 3-month strength stay Keep; the rest are Trim after two weekly ranks in a row, lowest first, at most two at a time; from 28 Oct also at most two newly marked a month, counted from the verdict log). Harvest and the sale-after date built the same day (`src/pm/harvest.ts`, card on the Tax tab; owner's settings: 50% haircut on a loss that only carries forward, 25% margin, 0.5% overnight-risk allowance, 60-day window; the wait estimate uses daily swing from closes, an untested formula; stocks failing the exit test are left out). Decision log follow-ups built (`src/pm/scoring.ts`, scoring rules version 1 registered 27 Oct 2026; 3/6/12 month columns in the Data tab log). Promote and Harvest became labels on Holdings and the Overview card on 28 Oct 2026 (`src/pm/promote.ts`: a held stock that passes the exit test and is on the latest night's shortlist, with the line's stop and the risk to it; a Promote name leaves the ten-name count; both are logged, and scored manually). The quantity to move is worked out per account under the Swing rules (`sizePromote`: one R, 20% cap, open-risk limits, position count, setup allowed on today's light, stop width). A "How to use" tab on the desk (`docs/HOW_TO_USE.md`) explains the routine and every label. Scoring version 2 (28 Oct 2026) added automatic rules for Promote (beat the average of the Keep names) and Harvest (tax value less charges less price gap, one session on); the Trim cap gained a limit of two newly marked a month, counted from the verdict log.
2. **Fund verdicts:** built 22 Oct 2026 (C-81): Keep, Watch and the sector-fund Exit are live, the back-test gate ran, and Replace is OFF (Strong band did not beat its category median reliably, 5 of 10 years); `fundVerdictSales` stays off. Index funds and ETFs: C-110 passed, Keep or Watch with Replace off. Conservative and Balanced Hybrid scored (C-109). Fund picks per group built 23 Oct (C-87, C-89). Still open: structural Exit for active funds (time-gated, about Oct 2027), The design's "top 3 by score" shortlist is dropped (owner, 30 Oct 2026): the C-87 single pick per group replaces it. Original text: Exit, Replace, Watch and Keep for held funds, the fund shortlist (top 3 by score), the back-test gate, and the design's score weights and measures (design 9.1, phase 3).
3. **Schedule CG CSV export** (design 7.1): built (`src/pm/cgexport.ts`, "Schedule CG working file" bar on the Tax tab: every sale grouped by return section, built in the browser, nothing uploaded). Not yet checked on real Groww data.
4. **Holdings-statement check:** built 27 Oct 2026 (`src/pm/snapshot.ts`, card at the top of the Data tab). Add the broker's holdings statement (CSV or Excel, stocks and funds); it is compared per ISIN with the tradebook and marks the account Verified or lists the differences. Written from common column names, not yet tried on a real Groww statement; the result lasts for the session only. Still to build: reconciliation against the P&L statement and contract notes. P&L check built the same day (`src/pm/plrecon.ts`, in the same Data-tab card): add the broker's profit and loss statement and pick the financial year; gains are compared stock by stock, with the ledger's charges added back. Contract-note reconciliation is still to build.
5. **INDmoney and US adapters:** FX and Rule 115, US dividends, CAS PDF reader (design 7, 11). The `us_stock` tax type exists and nothing feeds it.
6. **Liquidity book** (design 3). The liquidity buffer is out of allocation by owner decision (it sits outside the allocation), so it is not built as a floor.
7. **Allocation caps for sector and country, and the drawdown check:** built 27 Oct 2026. Sector, company and fund-house limits already existed; added a one-region limit on international money (default 70%, flagged on the region card) and the worst actual 12-month fall (deposits removed) against the profile's drawdown limit, on the Limits & goals tab. Caps are flags, not orders. From 28 Oct 2026 the fund-house limit also trims new-money fund suggestions (a fund whose house would pass the limit is left out and named); the company, sector and region limits do not trim buys.
8. **Tax gaps (28 Oct 2026 update):** checked the type rules against an AMC tax reckoner for FY 2025-26. Fixed: Conservative Hybrid funds (more than 65% in debt, a specified fund) are now taxed as debt funds (slab rate whatever the period when bought from 1 Apr 2023); their asset class stays Hybrid. Equity Savings funds: from 31 Oct 2026 (C-115) taxed as equity funds when the fund's own stated minimum equity is 65% or more (25 of 27 direct growth funds in the data), else on the cautious hybrid rule (Axis states 20%; one fund has no figure). Out of scope (owner, 28 Oct 2026: "we are not building a tax calculator here"): surcharge and any other whole-return tax work; tax figures stay estimates for decisions, before surcharge and cess. Also dropped by the owner on 28 Oct 2026 ("these are not needed"): folio-level FIFO, IDCW payouts and clubbing. Tax gaps are closed. Original list: estimated tax on gold, debt, international and hybrid gains (shown only as "other assets" at slab rate), pre-2025 gold and deemed-short windows, folio-level FIFO (the build uses ISIN), surcharge, fund IDCW payouts, clubbing rules.
9. **Books (built 28 Oct 2026):** a Swing lot older than `swingMatch.maxHoldSessions` (60, PROVISIONAL, set after research on 28 Oct: a swing trade is usually 2 to 10 trading days, the live exits average about 9 sessions on momentum names and the back-test engine closes at 60) is shown in Legacy; a sale within `exitFlagSessions` (5) of a close at or below the lot's stop is taken as the Swing exit without asking, the owner's own "no" still wins, and any other partial sale is still put to the owner as yes or no (`src/pm/books.ts`, `pipeline.ts`).
10. **Readers:** reader learning (profile hash stored and confirmed), account aliases from the client code, use of the confidence field. Done 31 Oct 2026: every sheet of a workbook is read (`readSheets`; a sheet that is not a tradebook is skipped, the file is rejected only if none reads), and the broker comes from the file's own columns (`detectBroker`: a trade-id column means Zerodha, an order-status column means Groww; if the columns do not say, the file-name guess is used). Also done 31 Oct 2026: holdings and P&L statements are read from the first sheet that holds the table (`firstSheetThatReads`), and the client code in a tradebook decides which account it belongs to (`clientKeyOf`, `routeByClientKey`): only a 16-character fingerprint of the code is kept, in the account's settings as `clientKey`; a file whose code belongs to another account, or differs from the account's earlier code, is stopped before anything is added, and an account with no code yet learns it from its next upload. A number in the file name is not used as a code. Still open: reader learning (profile hash stored and confirmed) and use of the confidence field. No rule changed.
11. **Corrections screen** for the break resolver (design 7.3) and the instrument override file (`data/portfolio/instrument-overrides.json`).
12. **Phase 8 follow-ups:** hybrid funds' real equity/debt mix (tiles built 27 Oct; 11 hybrid funds still have no mix data), the full searchable look-through list (built 27 Oct) and per-account look-through (built 28 Oct) are done. Still open: debt and international look-through (no country or issuer table).
13. **Phase 9:** built 30 Oct 2026 (C-111; see H). Open follow-ups: confirm it on a real night once the workflow has run with the private repo attached; the stale limit is 35 days (the owner uploads each account monthly); `scripts/holding-alerts.mjs` now loads the same inputs (`scripts/pm-nightly-lib.mjs`) and passes the swing answers, so its book labels match the page (fixed 30 Oct 2026).
    **C-112 (30 Oct 2026, doc fix):** the India room test is 3R, as the code has always run; the rules text said 2R and was corrected. **C-113 (built 30 Oct 2026):** the sized card and the nightly order message carry official candidates only ("Buy above", with tonight's close beside it); the paper book's capwaived and comparator picks are on a new Paper test tab and in their own nightly Telegram note, each tagged with its stream and never sized against real accounts. **C-114 (built 30 Oct 2026):** trades added by hand between uploads (the Trades tab on the Portfolio page, with a Taken button on each official order); they count in positions, open risk, sizing and the nightly exit alerts until an upload covers them, then are reconciled against the broker's file (`src/pm/manual.ts`); the stale check now uses a separate last-upload date. Not built: a hand-added trade that matches no shortlist line is shown as Legacy until the owner answers the near-match question, as for any buy; the old `portfolio/book/positions.json` trade book (`scripts/book-alerts.mjs`) is a separate mechanism and was not changed.
14. **Housekeeping from the audit (28 Oct 2026):** done: removed seven scripts nothing called (audit-india-actions, check-pending-demergers, fetch-results-dates, fetch-results-dates-hist, india-feed-hist-history, pm-report, pm-scan; all stay in git history). Checked and kept: `scripts/ref/verdict-before-c50.ts` (used by check-c50.mjs, not a duplicate), `us-screen.yml` (not retired: the tick dispatches it), `data/source-test/` (record-run.mjs still appends to it). README brought up to date (31 Oct 2026). Still open, parked by the owner on 31 Oct 2026 (to be picked up later): 70 MB of generated `site/` data committed to git. Moving it out needs a Cloudflare change: the Worker deploys with no build command, root directory `/site` and watch path `site/*`, so it would need root `/`, build command `node scripts/build-pm-site.mjs` (and `scripts/build-site.mjs`), `NODE_VERSION=22`, wider watch paths, and a preview-deploy test; the 275 MB already in history would stay.

### K. Decision gaps (owner request, 25 Oct 2026: "what is missing to take a conscious decision"; recorded here so none is lost)
Each item says what it is, whether it needs a source or a test first, and where it overlaps section J. Nothing below changes a verdict or score until a test registered in the Engine Rules passes.
1. **Sell-cost box on every fund and stock card** (facts only): tax on selling each lot (short or long term), exit-load window per lot, ELSS lock-in. Also record the missing exit loads (Parag Parikh Flexi Cap, UTI Mastershare, the liquid fund). Overlaps J8 and `src/pm/switchcost.ts`. **Built 25 Oct 2026** (first slice): an "If you sold all of it today" box on every fund, ETF and stock card in the Holdings tab (value, gain split long and short term, tax with the exemption left, exit load, what you keep, a bar of long-term, short-term, inside-load and locked money, the dates lots turn long-term with the tax saved by waiting, exit-load end, ELSS lock-in end). **Exit loads for the three funds recorded 25 Oct 2026** (private repo; Parag Parikh Flexi Cap read from the AMC page, UTI Mastershare and Axis Liquid from aggregator pages because utimf.com and axismf.com would not load; loads now support tiers and a free-units share). **Per-lot table built 26 Oct 2026** (a "Lot by lot" fold in the box: bought date, worth, gain, status, tax, exit load). UTI and Axis Liquid loads re-checked 26 Oct against a second aggregator: UTI agrees (1%), Axis Liquid matches the SEBI graded schedule; the AMC documents themselves still could not be opened, so that confirmation stays open. **Automatic exit loads built 26 Oct 2026** (owner: switching funds must not mean typing loads): monthly job `exit-loads-auto` reads the exit-load wording from the sharpely.in page of every Direct fund, parses it (`src/pm/exitnote.ts`: single and stepped tiers, free share, SEBI graded liquid schedule) into `data/funds/exitloads-auto.json`; the Portfolio page uses it for any fund without a typed record. After tuning (26 Oct): 1,645 of 2,019 Direct Growth schemes have a load (938 with a charge, 617 where the page says nil), 57 more are ETFs (no exit load), about 317 have no matching page (wound-up Franklin schemes, segregated portfolios, odd names); 14 of the 20 typed records covered; it caught a wrong typed period (Quantum Small Cap 180 days, not 365) and the missing free 10% on four funds, now corrected. Gaps: about a quarter of schemes have no matching page or no wording on it (those stay flagged to check), a few names differ from the AMFI name (UTI Mastershare is UTI Large Cap), and the page is an aggregator, not the scheme document.
2. **Risk strip for equity funds** (facts only): worst fall, volatility and worst day from NAV history, as the debt and international cards already show. The risk-aware score failed its 10-year test on plain equity (C-94: Strong 3 of 10, Weak 5 of 10), so these stay facts, not score inputs. Built 25 Oct 2026 (see STATUS, K2).
3. **Business facts for stocks (first slice built 25 Oct 2026):** the stock card now shows valuation (P/E, P/B, ROE, debt/equity), last-year and latest-quarter sales and profit growth, promoter, FII and DII holding with its change, and promoter pledge, for the 1,200 most traded stocks (monthly job `stock-facts`, data in `data/stocks/facts.json`; the job read 1,134 on its first run; banks and other stocks with no promoter show no pledge line). Facts only. Still open: news, results-quality checks, stocks outside the 1,200, and any test of whether these facts predict returns. Original note: earnings growth, valuation, debt, promoter holding and pledge, news. The desk reads price and volume only; the one company fact is the next results date. Needs a source probed for reliability first (as done for fund pages on 25 Oct). **Probed 25 Oct 2026:** Groww stock pages carry market cap, P/E, P/B, ROE, yearly and quarterly revenue and profit, and quarterly promoter, FII and DII holding. Promoter pledge is not on Groww or Screener and BSE's API refuses automated reads; NSE's quarterly shareholding filing (`corporate-share-holdings-master`, then the XBRL file it links to) does carry it, and the flag matched known cases (Adani Enterprises and Jaiprakash Power pledged; Reliance and Reliance Power not). Still to check: the pledged share count and percentage inside that file. Facts only until a registered test passes. The pledge count is the part not built (the first slice above shows the pledge flag).
4. **Overlap line on each fund card:** how much of this fund the household already owns through other funds (look-through exists in the "what you really own" view; J12). Built (the "Overlap with your other funds" box on the fund card).
5. **Debt funds (first slice built 25 Oct 2026):** probed the fund page: it carries no yield, maturity, duration or credit rating (holdings ratings are empty). What it does carry is every holding with its share, so debt fund cards now show a mix: government paper and cash and repo against bonds and money-market paper, and the largest issuer (`debtMix` in `src/pm/holdingsparse.ts`, filled by the monthly fund-holdings job). Still open: yield, maturity, duration and credit rating, which exist only in each fund house's monthly factsheet (about forty different layouts); the risk class (A to C credit, I to III rate) from each scheme document. Original note: credit quality, maturity or duration and yield are not scored or shown. Needs a source; yield, maturity, duration and rating remain not built.
6. **Tests that wait for time:** manager tenure, fund size and turnover (monthly record since 25 Oct 2026; first test possible about Oct 2027, rule registered then); cost in the score (C-108 was not testable; retest about Oct 2027 or sooner from the monthly AMFI expense-ratio log); holdings health (first 12-month result about Mar 2028; 3-month read 26 Jan 2027).
7. **International funds:** first slice built 25 Oct 2026. Fund size, yearly cost, exit load, benchmark and risk level now come from sharpely.in fund pages (monthly job `intl-facts`, `data/funds/intlfacts.json`, tiles on the fund card); 37 of 46 funds matched a page. The 9 without a page (Edelweiss ASEAN and Greater China, Franklin US Opportunities, three US Treasury bond FoFs, two Mirae Global X funds, Invesco EQQQ) could be matched by hand. **Region, currency and tax built 27 Oct 2026** (`src/pm/intlregion.ts`): each international fund is placed from its benchmark, then its name (United States, Europe, China and Hong Kong, emerging markets, Asia ex-Japan, South-East Asia, Brazil, developed ex-US, whole world, global theme, US bonds, Asia-Pacific property); the fund card shows Where it invests, Currency and Tax on gains (slab rate), and the Limits & goals tab shows where your international money sits by region. All 46 scored funds are placed. Still open: a true country table. The pages carry none and the overseas fund underneath is not published as readable data, so the region is the fund's stated target market, not today's holdings; a world or all-country fund is shown as mostly US without a number.
8. **Hybrid funds:** corrected 25 Oct 2026: Aggressive Hybrid, Balanced Advantage, Multi Asset Allocation and Equity Savings funds already get a score band and a Keep or Watch verdict (Replace is off for them). Conservative Hybrid and Balanced Hybrid are scored since C-109 passed on 25 Oct 2026 (Keep or Watch, Replace off). Not scored: Arbitrage funds (left out on purpose: near-identical hedged holdings, so a score would only rank cost). A rule for them would need a registered test first (J12 covers the equity and debt mix).
9. **Goals and household limits:** built 25 Oct 2026 (first slice, `src/pm/limits.ts`, two cards at the foot of the Allocation tab). Limits: one company and one sector as a share of household equity (funds opened up), one fund house as a share of fund and ETF money; starting defaults 10%, 30% and 35% (my choice, editable on the card). Goals: the owner enters name, amount and date only; the money is assigned automatically (`assignGoals`): nearest date first, a goal due within 3 years takes cash, liquid and debt only, up to 7 years it can also take gold, hybrid, index and international, beyond that it takes growth holdings first; a holding can be split between goals; the card shows what is set aside, the shortfall, the monthly need before growth and the money not assigned. The tier limits (3 and 7 years) are my defaults, not tested. Saved with each account (`household` in the account settings, `functions/_lib/store.ts`) so any browser sees them; before 26 Oct they were browser-only; sector comes from NSE's classification of about 500 stocks, so some equity shows as not classified; country limits are not built (fund pages carry no country mix); no verdict or sale is driven by them.
10. **Untested or unchecked items:** ELSS lock-in check, EPF decision, the 2027 holiday calendar (J-calendar note in STATUS; 31 Oct 2026: NYSE 2027 list staged in `data/calendar/pending/us-2027.json`, not loaded; India waits for NSE's December circular, then both go into `markets-2027.json`), the Allocation tab look-through check, the daily fund-data run (03:11 IST) and the first quarter-end checks.
11. **Corrections (J11), first part built 25 Oct 2026:** "Move to another account" for one holding's transactions (Trades tab holding card, and the Holdings table when one account is selected), changing the account and so the owner; account rename, delete and owner edit already existed. Built 28 Oct 2026: "Correct how a holding is treated" on the Data tab: per holding, change its tax/asset type (stocks and ETFs among stock types, funds among fund types), saved with the account (`types` setting) and applied in the pipeline. The break resolver already had its own answers under "Things to check". Not built: changing the fund a name maps to, or a holding's name.
12. **Built 25 Oct 2026 (for the record):** fund quality facts (C-108, information only), the shared fund card on the Funds tab for all five groups, the stock card in the same style, the 5-year return against same-segment index funds.


### L. Strategy build programme (owner request, 8 Nov 2026: "save this to the scope of work doc")
Owner decision, 8 Nov 2026: every strategy is built as a rule-based paper strategy, like the swing and momentum sleeves (registered rule, nightly signals, paper book with next-open fills and costs, benchmark, read date), then a composite scorer ranks stocks across strategy families and is paper-tested on fresh data. Where a fund already replaces a strategy (checked on expense ratio and track record) the desk keeps the fund and builds the rest. Nothing below changes a verdict or score until its test is registered in the Engine Rules and passes. Full spec, evidence and decisions: project doc `claude/factor-funds-spec-and-build-list.md` (sections 1 to 8); strategy evidence: `claude/strategy-universe-consolidated.md`. The tables below are copied from sections 9 and 10 of the first doc; if they differ, that doc is the later one.

### L1. Scope of work, in order

Sizes are relative (S, M, L), my own estimate, not a schedule. "Reg." means an Engine Rules row and a Test Register row are required before the first run. Every strategy package follows the contract in section 7.1.

### Wave 0: foundation (start here; the forward logs are time-gated, so they go first)

| # | Package | Category | Needs | Size |
|---|---|---|---|---|
| 1 | I-4 nightly forward facts log (growth, ROE, debt, holding, pledge) | Data | Existing stock-page reader | S |
| 2 | M-1 own Indian base rate for 3x and 5x in 5 years (price only) | Study | Price data including delisted names. Reg. | M |
| 3 | Strategy contract and shared paper-book runner, signal record, feature-store skeleton, collapsed Strategies view | Platform | Reuse the momentum-sleeve paper code | L |
| 4 | Data additions: index total-return series, fund assets, missing TERs | Data | NSE index history, AMFI | S |
| 5 | I-1 passive factor funds in the fund universe (section 2) | Fund layer | Package 4. Reg. as information | M |
| 6 | P-3 verify harvest, promote, trim, fund shortlist and CG export against the 21 Oct pending list | Verify | Repo check | S |
| 7 | I-2 filings reader: results, shareholding, pledge history, SEBI PIT, SAST, corporate actions, board meetings | Data | Decided 8 Nov: free route (NSE, EDGAR, yfinance for surprise); see section 8b | L |
| 8 | I-3 point-in-time store and survivorship-free universe | Data | Package 7 | L |

### Wave 1: price-only strategies (data exists; each is a paper strategy after package 3)

| # | Package | Category | Family | Size |
|---|---|---|---|---|
| 9 | Industry momentum, 6-12 months with 1-month skip, sector ETF rotation | Strategy | Momentum | M |
| 10 | 52-week-high proximity rank (new: ranking input and composite component) | Strategy | Momentum | S |
| 11 | Low-turnover momentum filter, as a variant of the sleeve | Strategy | Momentum | M |
| 12 | Channel breakouts (Donchian 20/55) and weekly 12-1 positional momentum | Strategy | Trend | M |
| 13 | Multi-asset trend layer and risk-parity yardstick (P-1) | Strategy | Allocation | M |
| 14 | Volatility targeting and exposure caps for the paper sleeve (P-2) | Overlay | Risk | M |
| 15 | Trend template as an India candidate filter, forward test (S-6) | Strategy | Trend | S. Reg. |
| 15b | Minervini-exact trend template book (owner choice 15 Nov 2026; proposal `docs/MINERVINI_BOOK.md`, adopted C-216 15 Nov 2026; one replay run; forward book bd-m1-minervini started) | Strategy | Trend | S. Reg. |
| 16 | M-2 price-only multibagger lift test (needs package 2) | Study | Multibagger | M |
| 17 | MAX/lottery flag and turn-of-month | Flag and strategy | Risk, calendar | S |
| 36 | Volatility contraction pattern (VCP, Minervini; added 14 Nov 2026 at the owner's request) | Strategy | Trend | M. Reg. |
| 36b | Minervini SEPA book, flat-base setups only (C-218, adopted 15 Nov 2026): bd-m2-sepaflat built, PAUSED 16 Nov by the owner after two negative replays; engine SEPA mode (intraday stop, half sale, 50-day rule, risk sizing). Contraction (VCP) bases parked: counter found 0 to 7 name-days a year; test on his worked examples awaits NFLX 2009 and MELI 2007 price files. Proposal `docs/MINERVINI_SEPA.md` v3 | Strategy | Trend | M. Reg. |

### Wave 2: exchange-data strategies (no full fundamentals needed)

| # | Package | Category | Needs | Size |
|---|---|---|---|---|
| 18 | Flags: ASM/GSM/ESM lists and anchor lock-in calendar (30 and 90 day). **15 Nov 2026: 18a adopted (C-208), snapshot job scheduled daily; 18b study run once (C-214), report only.** | Flag | Exchange lists, listing dates | M |
| 19 | Index inclusion and exclusion (S-4) | Strategy | NSE review announcements. Reg. | M |
| 20 | Bulk and block deals, with the prop-firm and round-trip filter. **15 Nov 2026: adopted (C-211); forward paper book bc-c2-bulkblock started.** Does not cover promoter or institutional holding changes (see 25). | Strategy | Exchange deal files; exit rule needed | M |
| 21 | Delivery-percentage accumulation. **15 Nov 2026: adopted (C-210), one replay (C-212), stop revised (C-213), forward paper book bc-c1-delivery started.** | Strategy | NSE delivery file; exit rule needed | S |
| 22 | Corporate actions: demergers (S-5), buybacks (S-7), rights, open offers, delistings, splits, bonus | Strategy | Corporate-action feed; exit rules needed | L |
| 23 | US: 13F best-ideas and short-interest exclusion (L-7) | Strategy | EDGAR, FINRA (independent of the India filings reader) | M |

### Wave 3: filings-dependent strategies (after packages 7 and 8)

| # | Package | Category | Family | Size |
|---|---|---|---|---|
| 24 | PEAD and results-day volume (S-1), reconciled with C-59 to C-62 | Strategy | Earnings | L |
| 25 | Promoter and insider open-market buying (S-2). **Owner asked 15 Nov 2026 whether the deal book covers promoter buying and institutional inflow: it does not (deals book only reads the exchange's bulk and block lists).** Package 25 now carries three inputs, drafted as one spec page: (a) insider and promoter trades from the SEBI insider-trading filings (open-market buys outside routine schedules, size against the person's holding); (b) takeover-threshold filings (SAST) as a confirming event; (c) quarterly change in promoter holding and in FII and DII holding from the shareholding filings (lagged by weeks; read as a slower, separate signal, with promoter pledge as an exclusion). Data in hand: shareholding and pledge for 21 to 26 quarters per stock (full from Sep 2021); insider-trade and SAST queries by date range work (SCOPE L3). Exit rule and the buyer-type rule (promoter versus other insider, size floor) are for the owner. Not started. | Strategy | Ownership | M |
| 26 | Forensic and dilution flags: pledge history, QIP and preferential, auditor events, Beneish, Altman, cash flow against profit (S-3, M-9) | Flag | Quality | M |
| 27 | Quality (QMJ-lite) and value (cash-flow yield, EBIT/EV) scores, needed as composite inputs even where funds cover the exposure | Strategy | Quality, value | L |
| 28 | Magic Formula, Graham defensive, Piotroski F-score | Strategy | Value, quality | M |
| 29 | CAN SLIM composite (PEAD, momentum, 52-week high) | Strategy | Earnings, momentum | M |
| 30 | Compounder Seed, Candidate B, consistent-compounder screen (M-3, M-4, M-8) | Strategy | Multibagger | L |
| 31 | M-7 growth variants (a to h, including sector-relative proxies) and M-10 ownership and neglect variants, as nested tests | Study | Multibagger | L |
| 32 | Superinvestor follower with the investor list fixed by rule first (L-6) | Strategy | Ownership | M |

### Wave 4: composite

| # | Package | Category | Needs | Size |
|---|---|---|---|---|
| 33 | Feature store populated with the point-in-time scores of the strategies above | Platform | Waves 1 to 3 | M |
| 34 | Composite v1, price-only (momentum, 52-week high, industry momentum, low volatility) | Composite | Wave 1. Reg. | M |
| 35 | Composite v2 by family, with the pre-registered combinations and nested tests | Composite | Waves 3 and 4. Reg. | L |

### Housekeeping (any time)
- Done 16 Nov 2026: two rows in `claude/strategy-universe-consolidated.md` corrected (momentum sleeve evidence now carries the desk's own C-129, C-131 and C-149 results; trend template and Minervini rows now carry C-135, C-216 to C-220).
- (Decided and done 8 Nov 2026: 0.20% wording corrected.)
- Add C-157 onward rows to Engine Rules and the Test Register as each package is approved.

Two additions beyond the 28 strategies: the 52-week-high rank and the quality and value scores, because the composite needs them as inputs.

---

### L2. Strategy definitions (plain language; numbers are set in each spec page, not here)

Numbers refer to the packages in section 9. Wave and size are from section 9 (size is relative, my own estimate; packages that cover several strategies share one size). Type: S strategy, F flag or exclusion, T study or test, O overlay, C composite.

| # | Strategy | Definition | Type | Wave | Size |
|---|---|---|---|---|---|
| 2 | Base-rate study (price only) | Count how often Indian stocks, including delisted ones, reach 3x or 5x within 5 years from any start date. This is the yardstick for every multibagger claim. | T | 0 | M |
| 9 | Industry momentum | Hold stocks from the industries that rose most over the past 6-12 months, skipping the latest month. Rotate monthly. A sector-ETF version holds the strongest sector ETFs. | S | 1 | M |
| 10 | 52-week-high rank | Rank stocks by how close their price is to the 52-week high. Hold the ones closest. | S | 1 | S |
| 11 | Low-turnover momentum | Among the strongest momentum stocks, prefer those with lower trading turnover (volume against shares available). High-turnover winners tend to fade sooner. | S | 1 | M |
| 12a | Channel breakout | Buy when the price closes above its highest high of the last 20 or 55 days. Exit on a close below the lowest low of a shorter window. | S | 1 | M |
| 12b | Weekly 12-1 momentum | Rank stocks by the past 12 months' return excluding the latest month, on weekly data. Hold the winners with ATR-based stops. | S | 1 | M |
| 13a | Multi-asset trend layer | Each month, hold Nifty 50, Midcap, gold, silver, gilt and US equity only while each one's own trend is up (positive 12-month return, or price above its 10-month average). Otherwise hold a liquid fund. | S | 1 | M |
| 13b | Risk-parity yardstick | Hold equity, gold and government bonds with weights inversely proportional to each one's volatility. A benchmark for the allocation layer. | S | 1 | M |
| 14 | Volatility targeting | Scale the momentum sleeve's exposure down when recent volatility is high, so its risk stays near a target. Reduces momentum crashes. | O | 1 | M |
| 15 | Trend template, India filter | Only consider stocks that pass the trend template (price above rising long averages, near highs, strong relative strength). Tests whether passing stocks beat failing ones. | S | 1 | S |
| 16 | Price-only multibagger lift test | Test whether nearness to the 52-week high, excluding lottery-type stocks, or a liquidity or size band raises the share of stocks that reach 5x in 5 years, against the base rate. | T | 1 | M |
| 17a | Lottery (MAX) flag | Flag stocks whose best single-day return last month was among the highest. Avoid them, because investors overpay for lottery-like stocks. | F | 1 | S |
| 17b | Turn-of-month | Be invested around the last and first trading days of each month and in a liquid fund otherwise. | S | 1 | S |
| 36 | Volatility contraction pattern | A base that tightens in steps: successive pullbacks each shallower than the last (for example 25%, 12%, 6%) with volume drying up, then a buy on the breakout above the last small range. The desk today only tests one volatility ratio (10-day over 50-day average range under 0.7) and distance to the 50-session high; it does not count pullbacks or check volume (Engine Rules review item 9, proposed). Step 1: measure pullback count, depth sequence and volume dry-up on every candidate and log them, with no filtering. Step 2: compare with the owner's yes or no on about 20 labelled charts. Step 3: a registered paper test against the plain base breakout, only if step 2 supports it. Spec page and pre-registration come first. | S | 1 | M |
| 18a | Surveillance flags | Mark stocks on the exchange surveillance lists (ASM, GSM, ESM). Exclude them from new entries. | F | 2 | M |
| 18b | Anchor lock-in flag | Mark IPO stocks near the 30-day and 90-day anchor-investor unlock. Avoid new entries because selling pressure can follow. | F | 2 | M |
| 19 | Index inclusion and exclusion | Buy stocks announced for inclusion in a major index before the effective date. Avoid or exit stocks announced for exclusion. | S | 2 | M |
| 20 | Bulk and block deals | After a disclosed large purchase by a genuine buyer, buy the next day. Filter out same-day round trips and trading firms. | S | 2 | M |
| 21 | Delivery-percentage accumulation | Buy when the share of volume taken into delivery jumps above its recent average while the price rises. | S | 2 | S |
| 22a | Demergers | After a demerger, hold the parent and the child stock for a long period. | S | 2 | L |
| 22b | Buybacks | Hold companies that buy back their own shares. A separate tender-offer arbitrage version is re-priced for the Oct 2024 tax change. | S | 2 | L |
| 22c | Rights, open offers, delistings | Event trades around these corporate actions. Samples are small. | S | 2 | L |
| 22d | Splits and bonus | Hold after a stock split or bonus issue and track the drift. | S | 2 | L |
| 23a | US 13F best-ideas | After quarterly filings, copy the largest, most concentrated positions of long-horizon fund managers. The filing lags by up to 45 days. | S | 2 | M |
| 23b | US short-interest exclusion | Avoid US stocks with the highest share of float sold short. | F | 2 | M |
| 24 | PEAD (post-earnings drift) | Buy stocks that beat earnings expectations strongly. Hold for 2-3 months while the price drifts toward the news. High volume on the results day strengthens the signal. | S | 3 | L |
| 25 | Insider buying | Buy stocks where promoters or insiders buy in the open market outside routine schedules. Hold from 6 months to 3 years. | S | 3 | M |
| 26 | Forensic and dilution flags | Exclude stocks showing weak accounting or dilution: high promoter pledge, QIP or preferential issues, auditor exits, profit not backed by cash flow, Beneish and Altman red flags. | F | 3 | M |
| 27a | Quality score | Rank by profitability and safety (high return on capital, gross profit over assets, low debt, cash earnings, stable earnings). Hold the top fifth, rebalanced yearly. | S | 3 | L |
| 27b | Value score | Rank by cheapness (cash-flow yield, EBIT over enterprise value). Hold the cheapest fifth, rebalanced yearly. | S | 3 | L |
| 28a | Magic Formula | Rank stocks on earnings yield and return on capital. Buy the best combined ranks, excluding financials. Yearly. | S | 3 | M |
| 28b | Graham defensive screen | Buy large, financially sound companies with a low P/E and P/B and a long record of positive earnings and dividends. | S | 3 | M |
| 28c | Piotroski F-score | Score nine yes-or-no tests of financial strength. Buy the high scorers among cheap stocks. | S | 3 | M |
| 29 | CAN SLIM composite | Buy stocks with strong earnings growth, a new high, and strong relative strength. Coded here as PEAD plus momentum plus 52-week high. | S | 3 | M |
| 30a | Compounder Seed | Each year pick 25 profitable, cash-generative, growing, not over-leveraged mid-sized companies near their highs. Hold 5 years, exit only if fundamentals break. | S | 3 | L |
| 30b | Fallen-and-rebuilding | Stocks that fell 50% or more over 5 years but are now profitable, growing and near highs. Hold 5 years. | S | 3 | L |
| 30c | Consistent compounder | Stocks whose profitability and growth held up in each of the past several years, with low debt. | S | 3 | L |
| 31 | Growth and ownership tests | Test whether growth (level, acceleration, against its sector) or ownership features (promoter holding, institutional buying, low coverage) improve multibagger hit rates beyond quality. | T | 3 | L |
| 32 | Superinvestor follower | After quarterly filings, buy stocks newly held by a fixed list of well-known investors, chosen by a written rule before looking. Hold about 3 years, exit when they exit. | S | 3 | M |
| 34 | Composite v1 (price-only) | Combine the ranks for momentum, 52-week high, industry momentum and low volatility into one score. Hold the top N. | C | 4 | M |
| 35 | Composite v2 (by family) | Combine momentum, value, quality, earnings and ownership families into one ranking with equal family weights. Hold the top N. | C | 4 | L |
- Total-TER ceiling, assets floor and tracking-difference band for counting a fund as a replacement.
- (Decided 8 Nov 2026: correct the 0.20% wording; done.)
- Filings: decided 8 Nov 2026, free route (section 8b). Still open: how complete the history is over time, and the as-of loader design.
- Whether S-5 (demergers) is worth building given the small sample.
- Whether L-6 (Indian superinvestors) is worth logging without any rigorous evidence.

### L3. Filings sources: decision and probe findings (8 Nov 2026)
Owner decision: free route only. Probes ran on the GitHub runner on 8 Nov 2026 (five stocks per market, so completeness across the universe is not yet checked).

**India (NSE endpoints answer from the runner with no cookie warm-up)**
- Shareholding and pledge: 21 to 26 quarterly filings per stock, back to 2015 to 2021, with broadcast dates; pledge is in the linked XBRL file.
- Quarterly results: 47 to 158 filings per stock, back to 2007 (large names) or 2019 (KPIT), with filing dates; one market-wide call returned 2,906 filings for Jan to Mar 2021. The per-stock list stops about Jan 2025, so recent quarters come from the market-wide call.
- Insider trades (PIT): date-range queries work; 13,802 trades for Jan to Mar 2019 in one call.
- SAST: `corporate-sast-reg29` answers (4 to 20 filings per stock back to 2021); the other name tried gave 404.
- Announcements (results dates, buybacks): 640 to 3,375 per stock, Reliance back to 2004. Board meetings: about 20 per stock including upcoming. Corporate actions: returns oldest records only; the desk's own 2019 history stays the source. The pledge-only endpoint returns empty; BSE API refuses (403).

**US**
- SEC EDGAR (needs the SEC_UA contact): company facts carry `filed`, `form`, `fy`, `fp` per value, back to 2007 to 2009 (2015 for CELH); Form 4 lists back to 2015 to 2020 with transaction XML; 13D/G and 13F (Berkshire 39 filings to 2017) in the same lists; filing times present.
- Cautions: concept tags change over time (revenue moves between tags), and each fact repeats for every filing that reported it, so an as-of view takes the earliest `filed` per period.
- FINRA short interest: pipe-delimited files download, including 2019. Nasdaq earnings calendar answers (EPS forecast, fiscal quarter; surprise not supplied).

**yfinance (version 1.8.0)**
- `get_earnings_dates`: estimate, reported EPS, surprise %; back to 2002 to 2008 for large names, 2010 to 2019 for others; uneven (JPPOWER stops at 2015). Used for the earnings-surprise number only.
- Quarterly statements only 5 to 7 quarters; insider transactions about two years (US) and mostly empty for India; holders are snapshots; nothing for delisted names (SIVB empty).

**Completeness probe, round 2 (8 Nov 2026; 57 listed India stocks sampled every 20th by traded value, 8 stocks absent from today's market, 61 US stocks, 15 yfinance-checked absent names; `data/probe-filings-coverage.json`, `data/probe-yfinance-coverage.json`)**
- India results: quarters are 99% complete on average (minimum 92%) from the first filing (median 2013) to Dec 2024; 14 of 49 stocks have one or more missing quarters. Each quarter usually has a standalone and a consolidated filing (consolidated is 35% of records), so an as-of loader must keep both and choose one by a written rule. Every record has an XBRL link, but only 46 of 46 newest files, 27 of 49 mid-history files and 21 of 49 oldest files held the revenue and profit tags I looked for (the rest are 404 or lack those tags): **results history before about 2020 is patchy in structured form.**
- **India results from Q4 FY25 onward (found, 8 Nov 2026):** the old results endpoint covers filings up to the March 2025 filing window (about 3,865 filings), then almost nothing, because results moved to SEBI's integrated filing. The new endpoint is `/api/integrated-filing-results?index=equities&type=Integrated Filing- Financials` with `symbol`, `period_ended` (for example 30-Jun-2025), `page` and `size` (size up to 5,000 answered). It returns 3,190 to 4,996 filings per quarter end from 31-Mar-2025 to 30-Sep-2026 (2,172 to 2,366 symbols; Sep 2026 partial at 1,701), and 0 for the 31-Dec-2024 quarter, which the old endpoint covers, so the two endpoints join without a gap. Each record has `broadcast_Date`, `qe_Date`, Standalone or Consolidated, `type_Sub` (Original or revised), `revised_Date` and an XBRL link. Of 33 sampled stocks, 30 returned filings (the three without are renamed or merged names). The XBRL files (served as XML) carry revenue from operations, profit before tax and profit for the period under `in-capmkt` tags with the unit in rupees (rounded to a crore or less); banks use different tags (for example `RevenueOnInvestments`, `ProfitLossForThePeriod`), so the loader needs a tag map per format (Ind AS, banking). I did not check which period (quarter or cumulative) the `OneD` context holds, or EPS tags.
- **Results dates as a fallback:** the announcements endpoint carries results-like announcements (outcome of board meeting, financial results) with timestamps through Nov 2026 for all 20 stocks sampled (9 to 28 since Feb 2025 each).
- India shareholding: 100% of quarters present from Sep 2021 to Sep 2026 for listed stocks (the per-stock list starts in 2021); 133 revised filings were seen, so the loader keeps both the original and the revision date. Pledge and percentage tags were found in 166 of 170 files checked.
- India PIT: market-wide yearly calls return 3,729 (2015) to 58,542 (2018) trades and 13,545 (2025); no cap observed at year size. Whole history from 2016 is usable.
- Stocks absent from today's market: 3 of 8 had a results list (to 2022 on median) and 2 of 8 had shareholding. Delisting history is partial and not survivorship-free.
- US (EDGAR): 59 of 61 sampled had company facts (one no CIK, one 404). Net income, assets, equity and operating cash flow present for 53, 53 and 52 of 59 and revenue for 49 of 59 (diluted EPS 48), with a median 15 years of filings (from about 2011). Revenue and equity sit under several tags (36 of 49 and 33 of 53 needed more than one), so the loader needs a tag fallback chain. Form 4: the recent list reaches back to a median of Feb 2020, with older pages for 34 of 60 stocks.
- US delisted filers: SVB, Bed Bath and Beyond and CIT still have filings and company facts on EDGAR; First Republic and Signature have filings but no company facts (404). So EDGAR keeps delisted history, but the ticker list does not, and the loader needs CIKs from another source.
- FINRA short interest: files found for Jun and Dec of 2018, 2020, 2022 and 2024; none found for 2008 to 2016 under the file-name pattern tried, so history is from about 2018 (unconfirmed for earlier years).
- yfinance earnings surprise: US 55 of 61 stocks have at least eight reported quarters with estimates (median first date Aug 2002); India 41 of 65, 15 empty (including the absent names), median first date Nov 2015. Use for large and mid caps; do not depend on it for small caps.

**Close-out (probe round 4, 8 Nov 2026):** the `OneD` context is the quarter and `FourD` the year to date; EPS tags exist (Ind AS: `BasicEarningsLossPerShareFromContinuingAndDiscontinuedOperations`; banking: `...AfterExtraordinaryItems`). Results XBRL exists from about 2019 (`in-bse-fin` tags) and returns 404 for 2010 to 2016, so structured India fundamentals before 2019 are not available free. FINRA's earliest file found is 29 Dec 2017 (earlier dates refused; the API returned nothing for 2012 and 2015). SEC's `cik-lookup-data.txt` maps names to CIKs for every filer ever, but no ticker-to-CIK history exists, so one must be built for delisted US filers.

**Still open:** the standalone-versus-consolidated and revision rules (design decisions), the tag maps, a ticker-to-CIK history, FINRA publication lag, and a full-universe completeness check once a loader exists. All data points, sources, fallbacks and open items are tracked in the separate register `docs/DATA_SOURCES.md` (project copy `claude/data-sources-register.md`).

**Build standard (8 Nov 2026, C-158):** every strategy above is built to `docs/STRATEGY_BUILD_STANDARD.md` (file shape, build order, documents, UI, definition of done).

**Filings loader (8 Nov 2026):** specified in `docs/FILINGS_LOADER_SPEC.md` (implements C-157). Risk, kill-line and fund rules for all new strategies: C-159.

### L4. Batch A status (13 Nov 2026)

Wave 3 items for the fundamentals family that did not need new data are built: the company-figures table, post-earnings drift, value-lite, quality-lite, fallen-and-rebuilding, compounder-lite, a Graham-lite list and forensic flags (rules in docs/BATCH_A_RULES.md, C-191 to C-198). The balance sheet and cash flow now exist in the stored filings for newer quarters, so Magic Formula, Piotroski F-score, full quality, EBIT/EV and cash-flow-yield value and the Compounder Seed (rows 27, 28 and 30a above) are no longer blocked on data; each still needs its own written rule and the owner's approval. US versions wait for the EDGAR facts (loader spec step 6).

US versions (14 Nov 2026): the SEC facts loader and the five US books are built and wait for the owner's adoption of docs/BATCH_A_US_RULES.md; no US replay (survivor-only prices).

### L5. Strategy programme status (6 Dec 2026, brought forward 20 Dec 2026; checked against the Test Register, C-1 to C-294)
Method: each package matched to Test Register rows by name and number. A package with no row found is shown as "no row found", which means not tested under that name, not proof that nothing exists; check before building.

**Closed by a registered test (no book, or book running paper only):**
- 2, 16 multibagger base rate and price-only lift: C-251 to C-255. New-high rules M1 to M4 pass in India (books bc-hl-m3 and bc-hl-m4 running, C-257); fail in the US (C-252).
- 9, 10, 11, 12, 15, 15b trend and momentum family: first-wave books and trend leaders (C-234 to C-237); Minervini book adopted (C-216).
- 13 trend layer: C-273 (US passes on drawdown; India does not as a stand-alone); US paper book tl-us-trend running (C-275).
- 14 volatility targeting: built (fw-c167-voltarget).
- 17 turn-of-month: first-wave book.
- 18 flags: 18a adopted (C-208), 18b report only (C-214).
- 19 index inclusion and exclusion: **both cells FAIL**, deletion rebound (C-284) and announcement-to-effective run (C-286). Closed in India.
- 20 bulk and block deals, 21 delivery accumulation: books bc-c2 and bc-c1 running.
- 22 corporate actions: C-278. Buyback run-in cell passes historically but NSE lists ex-dates only 2 to 5 days ahead (two buybacks seen) against the 14 needed, so no book (closed 20 Dec 2026, CORPACT addendum); the feed job keeps running. Rights, bonus, split and demerger cells did not pass. Open offers and delistings: no row found.
- 24 PEAD and results-day volume: Batch A book A1; C-244 (strong results event) and C-266 (acceleration) fail.
- 25 promoter and insider buying: C-267 to C-270 fail the bar; C-269 L1 passes but is the new-high effect, exploratory book bc-ins-high running (C-271). SAST (C-272) fails.
- 26 dilution flag: C-274 fails in both markets. Beneish, Altman, pledge history, auditor events: no row found.
- 27, 28, 30 quality, value, Magic Formula, Piotroski, compounder: Batch A and B books running (A2, A3, A5, A6, B1 to B3); VALUE-1 (C-258 to C-260) thin, no new book; quiet compounders (C-263) fails; Compounder Seed forward log running (C-277).
- 36, 36b VCP and flat-base SEPA: flat-base book paused (16 Nov); VCP as its own package: no row found.
- US: short interest (C-276) fails; IPO base (C-225 to C-231) and lock-up (C-224) closed.

**New since 16 Nov (not in the original package list):** short-horizon daily signals (C-279) and the opening-print check (C-280, edge is the unfillable open, closed); low-volatility sleeve (C-281 fails one condition, then adopted as a labelled exception, book lv-c285-lowvol from 7 Dec, C-285); episodic pivot (C-282, C-283, underpowered, parked); growth-factor and price-leak audit (C-256, C-261).

**Open, no row found (candidates for the next tests; none needs new data except 13D):**
- 23 US 13F best-ideas; 32 superinvestor follower (13F and 13D; investor list fixed by rule first).
- 29 CAN SLIM composite (inputs exist: PEAD, momentum, 52-week high).
- 31 growth and neglect variants as nested tests.
- 5 passive factor funds in the fund universe; 4 index total-return series.
- 6 verification of harvest, promote, trim, fund shortlist and the CG export against the 21 Oct list.
- US net shareholder yield (dividends, buybacks, issuance): needs a new SEC XBRL pull in the GitHub runners; the cloud sandbox cannot reach EDGAR.

**Added 7 to 20 Dec 2026 (rows C-285 to C-294):**
- Scoring each stock on technical and fundamental traits: SCORES (C-288, monthly, fails the net-cost bar) and SCORES-LONG (C-289, 3 to 24 month holds; the technical score nearly passes at 12 months, +4.6% net, but not better than 52-week-high or momentum alone; fundamental and combined fail). No composite book (packages 33 to 35 stay unbuilt).
- COMBO-WINNERS (C-290, 175 trait combinations, underpowered: fundamentals only fill in from 2021) and COMBO-2 (C-291, lighter fundamental traits, scoring from 2019): fail. Closest rule, momentum plus latest-quarter profit growth, failed only its pre-crash check on thin data. Forward paper book mp-c291-momprofit (C-292), first fill 18 Dec 2026, first read Jun 2027.
- EARNMOM (C-293): earnings-reaction momentum plus 12-1 momentum passes its pre-set bar (net +3.4% per 6 months, year t 2.08) with cautions (three ideas tested; +5.3% then +1.5% between halves; 2025 negative). Reaction alone and quality plus momentum fail. Forward paper book cm-c293-carmom (C-294), first fill 18 Dec 2026, read Jul 2027.
- Low-volatility book lv-c285-lowvol first fill confirmed (30 names, 8 Dec).
- 22 corporate actions: the buyback run-in book is closed as not buildable (lead time 5 and 2 days against 14 needed; CORPACT addendum 20 Dec). Not a feed fault.
- Nothing in the 7 to 20 Dec work changed the "Open, no row found" list above except that quality plus momentum now has a row (C-293, quality only from Feb 2022).

**Started 24 Dec 2026 (C-296):** STACK forward book (two or more passed signals); reads Jun and Dec 2027.

**Built 23 Dec 2026 (C-295):** one technical, fundamental and consolidated score per stock, nightly, information only (SCORES rule unchanged); the monthly dated copies in data/india/scores start the point-in-time log that package 33 needs.

**Not started:** 33 feature store (full), 34 composite v1 (price-only), 35 composite v2 as a traded book. They wait for the live books to age (first reads at 6 and 12 months; seed track monthly).

**Time-gated:** MOMPROFIT and CARMOM first reads (Jun to Jul 2027); live book reads at 6 and 12 months; fund manager, size, turnover and cost tests about Oct 2027; 2027 holiday calendars (India after NSE's December circular; the NYSE list is staged).
