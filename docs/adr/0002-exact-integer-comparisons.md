# Flags and card order are decided on exact integers

Floating-point division misses real thresholds: a move from ₹20.60 to ₹21.63 is exactly 5%, but computes as 4.999999999999988%. So we hold prices in paise and compare by multiplying, never by dividing: a move is Large when `move × 100 >= 5 × previous close`, and two stocks are ordered by cross-multiplying their changes.

## Considered Options

- **Round to two decimals, then compare.** Simpler, but 4.996% would become 5.00% and get the wrong flag.

## Consequences

- Rounding happens only for display. A number that would round up to a limit it didn't reach is rounded towards zero, so the screen never contradicts the flag.
- Flags use ordinary numbers. The import limits on price and volume keep every product in their rules below `Number.MAX_SAFE_INTEGER`.
- Card order uses `BigInt`. It multiplies a price change by a price, and two prices near the import limit multiply to far more than `Number.MAX_SAFE_INTEGER`, where rounding could swap two cards.
