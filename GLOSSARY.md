# Mini Morning Brief

A fact-only daily summary of the stocks a user follows. It reports what the price data shows and never gives advice or a prediction.

## Language

### The brief

**Brief**:
The set of **Cards** for every stock on the **Watchlist**, for one **Brief Date**.
_Avoid_: Report, digest

**Brief Date**:
The date a **Brief** describes. When none is chosen, it is the latest date in the data.
_Avoid_: Today, report date

**Card**:
One stock's part of a **Brief**: its **Facts**, its **Flags** and one **Sentence**.
_Avoid_: Tile, row

**Fact**:
A number taken or calculated from stored prices and volumes, never an opinion or a forecast.
_Avoid_: Insight, signal

**Sentence**:
The one plain-language line on a **Card**, built only from its **Facts**.
_Avoid_: Summary, commentary

**Watchlist**:
The stocks the user has chosen to follow. There is one, shared by everyone who uses the app.
_Avoid_: Portfolio, holdings

**Instrument**:
A stock the app knows about, identified by its symbol. It may or may not be on the **Watchlist**.
_Avoid_: Company, ticker

### Facts

**Trading Day**:
A date on which a given stock has a price row. Each stock has its own trading days.
_Avoid_: Business day, calendar day

**Previous Close**:
A stock's close on its last **Trading Day** before the **Brief Date**, always shown with that day's date.
_Avoid_: Yesterday's close

**Day Change**:
The move from the **Previous Close** to the close on the **Brief Date**, as a percentage of the **Previous Close**.
_Avoid_: Return, gain

**20-Day Window**:
A stock's 20 **Trading Days** before the **Brief Date**, not including the **Brief Date** itself.
_Avoid_: Last month, past 20 calendar days

**Volume Ratio**:
Volume on the **Brief Date** divided by the average volume of the **20-Day Window**.
_Avoid_: Relative volume

**20-Day High**, **20-Day Low**:
The highest and lowest close in the **20-Day Window**. Highs and lows reached during a day don't count.
_Avoid_: Intraday high, intraday low

### Flags

**Flag**:
A label on a **Card** saying that a **Fact** met a fixed rule. A card can have several.
_Avoid_: Alert, signal, recommendation

**Flag Level**:
How strongly a **Flag** stands out: Critical, Caution or Info. It describes the size of an event, not whether it is good or bad.
_Avoid_: Severity, risk

**Large Move**:
A Critical **Flag** for a **Day Change** of 5% or more, up or down.

**Notable Move**:
A Caution **Flag** for a **Day Change** of 2% or more but below 5%, up or down.

**Volume Spike**:
A Caution **Flag** for a **Volume Ratio** of 2.0 or more.

**New 20-Day High**, **New 20-Day Low**:
An Info **Flag** for a close above the **20-Day High** or below the **20-Day Low**. An equal close doesn't count.

### Missing data

**Not Enough History**:
The state of a stock that has a price on the **Brief Date** but no full **20-Day Window** before it. It gets no **Flags**.
_Avoid_: New listing

**No Price Data**:
The state of a stock with no price row on the **Brief Date** when other stocks have one. It doesn't say why the row is missing.
_Avoid_: No trade, did not trade

### Import

**Rejected Row**:
A row in the price file that breaks a rule. It is reported with a reason, never repaired and never stored.
_Avoid_: Fixed row, bad data

**Duplicate**:
A valid row identical to an earlier valid row for the same stock and date.

**Conflict**:
Valid rows in one file that disagree: different values for the same stock and date, or different names or sectors for one stock. The first is kept and the disagreement is reported.
_Avoid_: Duplicate

**Correction**:
A stored price replaced by a different value from a later import.
_Avoid_: Conflict
