# SHORT-1: does high short interest (US) mark stocks that lag, so that it is worth an exclusion flag? Registered 2 Dec 2026, before the run
Paper only; not financial advice. US only (the FINRA files cover US listings; India's equivalent is not public at stock level). Data: FINRA biweekly short-interest files, exchange-listed names (data/us/short, loaded 2 Dec 2026 by backfill-short). A file is usable from 14 calendar days after its settlement date (FINRA publishes about 7 business days later; the margin is deliberate). At each month-end the latest usable file is used; a name needs a figure from that file and a figure from the file two settlement dates earlier (about a month) for the rising-shorts group.
## Groups (fixed, family of 3)
S1 crowded: days-to-cover (FINRA's own figure: short shares over average daily volume) in the top tenth of that month's liquid cross-section.
S2 rising shorts: short position up 25% or more over two settlement dates and days-to-cover at least 3.
S3 uncrowded (read only): days-to-cover in the bottom fifth.
## Universe, outcomes, samples
Liquid: 20-session average dollar volume >= $2 million and adjusted close >= $5 on the month-end (survivors-only US store; the price-adjustment leak touches the price floor only). Outcomes as in DILUTION and SAST: median 12-month excess over the same-month liquid median, top-quintile share (20% base), 3x within 756 sessions where complete. Month-ends 2018-06 to 2025-10; halves 2018-06 to 2021-12 and 2022-01 to 2025-10.
## Bar (S1, S2; both halves)
n >= 300 stock-months per half; median excess <= -3 points; top-quintile share <= 16%. Passing means "worth a crowded-short exclusion flag in the US books", nothing more. S3 is not part of the bar.
## Reading cautions (written before the run)
The store holds survivors only, so shorted names that failed are missing: this biases against finding the effect, so a pass would be conservative and a fail is weaker evidence. 2021 contains the short squeezes (crowded names rose); the by-year line is shown so one year cannot carry or hide the result. One run; family of 2 tested groups.
