import type { ExactFacts, Flag } from "./types.js";

// In the order of the flag table in DESIGN.md.
export function flagsFor({ close, volume, previousClose, window }: ExactFacts): Flag[] {
  if (previousClose === null || window === null) return [];
  const flags = moveFlags(Math.abs(close - previousClose.close), previousClose.close);
  if (window.volumeSum > 0 && volume * 20 >= 2 * window.volumeSum) flags.push({ name: "Volume spike", level: "Caution" });
  if (close > window.high) flags.push({ name: "New 20-day high", level: "Info" });
  if (close < window.low) flags.push({ name: "New 20-day low", level: "Info" });
  return flags;
}

// Multiplies instead of dividing, so the limits are exact (ADR 0002).
function moveFlags(move: number, previousClose: number): Flag[] {
  if (move * 100 >= 5 * previousClose) return [{ name: "Large move", level: "Critical" }];
  if (move * 100 >= 2 * previousClose) return [{ name: "Notable move", level: "Caution" }];
  return [];
}
