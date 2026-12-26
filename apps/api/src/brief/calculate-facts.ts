import type { ExactFacts, Facts, StockHistory, TradingDay } from "./types.js";

const WINDOW_DAYS = 20;

// The flag limits, in the units each number is rounded in. A displayed number must not
// reach a limit that the exact number didn't, or the card would contradict its flags.
const CHANGE_LIMITS_IN_HUNDREDTHS = [200, 500];
const VOLUME_LIMITS_IN_TENTHS = [20];

// Null when the stock has no row on the brief date.
export function calculateFacts(stock: StockHistory, briefDate: string): Facts | null {
  const [briefDay, previousDay] = stock.days;
  if (briefDay?.date !== briefDate) return null;
  const { close, volume } = briefDay;
  const previousClose = previousDay === undefined ? null : { date: previousDay.date, close: previousDay.close };
  const window = windowOf(stock.days.slice(1, WINDOW_DAYS + 1));
  return {
    close,
    volume,
    previousClose,
    window,
    changePercent: previousClose === null ? null : formatChange(close, previousClose.close),
    volumeRatio: window === null || window.volumeSum === 0 ? null : formatVolumeRatio(volume, window.volumeSum),
  };
}

function windowOf(days: TradingDay[]): ExactFacts["window"] {
  if (days.length < WINDOW_DAYS) return null;
  const closes = days.map(({ close }) => close);
  return {
    high: Math.max(...closes),
    low: Math.min(...closes),
    volumeSum: days.reduce((sum, { volume }) => sum + volume, 0),
  };
}

function formatChange(close: number, previousClose: number): string {
  const difference = close - previousClose;
  const hundredths = roundBelowLimits((Math.abs(difference) * 10_000) / previousClose, CHANGE_LIMITS_IN_HUNDREDTHS);
  const sign = difference < 0 && hundredths > 0 ? "-" : "";
  return sign + (hundredths / 100).toFixed(2);
}

function formatVolumeRatio(volume: number, volumeSum: number): string {
  return (roundBelowLimits((volume * WINDOW_DAYS * 10) / volumeSum, VOLUME_LIMITS_IN_TENTHS) / 10).toFixed(1);
}

function roundBelowLimits(value: number, limits: number[]): number {
  const rounded = Math.round(value);
  return limits.includes(rounded) && value < rounded ? rounded - 1 : rounded;
}
