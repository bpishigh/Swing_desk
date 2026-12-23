# STACK: a forward paper book on stocks that carry two or more signals that have passed a registered test. Registered 24 Dec 2026, before the first fill
Paper only; not financial advice. Owner go, 24 Dec 2026 ("OK", after the proposal of 24 Dec). Rule C-296. Nothing is run on past prices: the three inputs passed their tests on 2018 to 2026 data, so scoring that history again would flatter the stack by construction. The only clean test is forward.

## Question
Does stacking signals that each passed a test beat holding the names of any one of them, and beat the equal-weight top-500 line, after costs?

## The rule (src/engine/stack-signals.ts, book sk-c296-stack)
Review on the first session of each month, and once at the start. Pool: the top 500 names by traded value (the Batch A list), with at least 240 valid closes in the last 252 sessions. A name counts one for each signal it is in:
- MOM: 12-1 month momentum in the top third of the pool (evidence: C-129 to C-149, momentum sleeve and books).
- CAR: the CARMOM signal that night: top third on the market-adjusted 3-day reaction to its latest results and on 12-1 momentum (evidence: C-293 pass, with cautions).
- NH: a new high, meaning the close equalled the name's own 252-session closing high on at least one of the last 21 sessions. This is a state version of the new-high leader events (C-257); it has no market-trend gate, no 126-session-strength condition and no trailing stop, so the C-257 result transfers only loosely. Disclosed.
A name fires when it counts two or more. Fired names not already held are bought at the next open (C-139), equal weight, with a tranche of 1/6 of the book each month, and sold 126 sessions after entry. No stop. House cost 1.3% round trip, liquidity floor as the Batch A books.

## Disclosed before the run
- CAR needs the momentum top third, so a CAR name always counts two: the rule is "CAR, or MOM together with NH". The stack is therefore the CARMOM names plus the momentum names that are also at a recent new high. First look (23 Dec, no fills): 117 names would fire, of which 69 are CARMOM names.
- Stacking inputs that overlap is not independent evidence. The test measures whether the extra names (momentum with a new high) are as good as the CARMOM names; it does not make three tests out of one.
- The three inputs were chosen after seeing which tests passed. That is why there is no backtest and why the forward read carries the whole weight.
- Quality, value, growth and dilution parts of the stock score are left out because their tests failed (C-288, C-289).
- The Stock scores tab column "signals with a passed test" uses the new-high books' holdings for NH; the book here uses the 21-session new-high state. Same idea, slightly different sets.
- The book builds up over its first 6 months, so cash weighs on early comparisons (as the CARMOM and MOMPROFIT books).

## Reads and bar (written now, applied at the read, not changed after)
First read in Jun 2027 (the book is fully built after six monthly tranches), second read in Dec 2027. Compared with: Nifty 500 and the equal-weight top-500 line (the house comparators), and, as information, the CARMOM book (cm-c293-carmom) over the same months.
Pass at the Dec 2027 read, all of:
1. Net return since the book's first full month exceeds the equal-weight top-500 line by more than 0 with the year-clustered or monthly-excess t above 1.5 (a forward read of about 12 monthly points cannot support more; stated so it is not over-read).
2. Net return at least equal to the CARMOM book over the same months (the best single input). If it is lower, the stack adds nothing and CARMOM stays the book.
3. The kill line of C-174 is not hit.
Kill at any read: C-174 drawdown line. Fail at Dec 2027: any of 1 to 3 not met. A pass adopts nothing by itself; it makes the stack a candidate for a registered follow-up on a larger forward sample.

## Not tested
Other counts (three signals only; two or more is the only count run), other holds, tranche sizes, a market-trend gate, US. One book, one rule.
