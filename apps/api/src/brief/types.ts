// Money is always whole paise. Dates are YYYY-MM-DD.

export type TradingDay = { date: string; close: number; volume: number };

// Trading days up to and including the brief date, newest first.
export type StockHistory = { symbol: string; days: TradingDay[] };

// Whole numbers only. Flags and card order are decided on these, never on the rounded text in Facts.
export type ExactFacts = {
  close: number;
  volume: number;
  previousClose: { date: string; close: number } | null;
  // The 20 trading days before the brief date. Null when there are fewer.
  window: { high: number; low: number; volumeSum: number } | null;
};

export type Facts = ExactFacts & {
  // Rounded for display: "3.20", "-6.40", "0.00". Null without a previous close.
  changePercent: string | null;
  // Rounded for display: "2.6". Null without a full window, or when its average volume is 0.
  volumeRatio: string | null;
};

export type Flag =
  | { name: "Large move"; level: "Critical" }
  | { name: "Notable move"; level: "Caution" }
  | { name: "Volume spike"; level: "Caution" }
  | { name: "New 20-day high"; level: "Info" }
  | { name: "New 20-day low"; level: "Info" };

export type Card =
  | { status: "complete"; symbol: string; facts: Facts; flags: Flag[]; sentence: string }
  | { status: "notEnoughHistory"; symbol: string; facts: Facts; flags: []; sentence: string; tradingDays: number }
  | { status: "noPriceData"; symbol: string };

export type Brief = { date: string; cards: Card[] };
