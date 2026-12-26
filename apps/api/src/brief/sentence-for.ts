import type { Facts } from "./types.js";

const rupees = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" });

export function sentenceFor(symbol: string, { close, changePercent, volumeRatio }: Facts): string {
  const parts = [`${symbol} closed at ${rupees.format(close / 100)}`];
  if (changePercent !== null) parts.push(describeChange(changePercent));
  if (volumeRatio !== null) parts.push(`on ${volumeRatio} times its 20-day average volume`);
  return `${parts.join(", ")}.`;
}

function describeChange(changePercent: string): string {
  if (changePercent === "0.00") return "little changed (0.00%)";
  return changePercent.startsWith("-") ? `down ${changePercent.slice(1)}%` : `up ${changePercent}%`;
}
