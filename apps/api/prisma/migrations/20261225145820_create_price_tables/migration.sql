-- CreateTable
CREATE TABLE "instruments" (
    "symbol" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "sector" TEXT NOT NULL,

    CONSTRAINT "instruments_pkey" PRIMARY KEY ("symbol")
);

-- CreateTable
CREATE TABLE "daily_prices" (
    "symbol" TEXT NOT NULL,
    "trade_date" DATE NOT NULL,
    "open" DECIMAL(12,2) NOT NULL,
    "high" DECIMAL(12,2) NOT NULL,
    "low" DECIMAL(12,2) NOT NULL,
    "close" DECIMAL(12,2) NOT NULL,
    "volume" BIGINT NOT NULL,

    CONSTRAINT "daily_prices_pkey" PRIMARY KEY ("symbol","trade_date")
);

-- CreateTable
CREATE TABLE "watchlist_items" (
    "symbol" TEXT NOT NULL,
    "added_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "watchlist_items_pkey" PRIMARY KEY ("symbol")
);

-- AddForeignKey
ALTER TABLE "daily_prices" ADD CONSTRAINT "daily_prices_symbol_fkey" FOREIGN KEY ("symbol") REFERENCES "instruments"("symbol") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "watchlist_items" ADD CONSTRAINT "watchlist_items_symbol_fkey" FOREIGN KEY ("symbol") REFERENCES "instruments"("symbol") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Written by hand: Prisma's schema can't describe check constraints.
ALTER TABLE "daily_prices"
    ADD CONSTRAINT "daily_prices_prices_above_zero" CHECK ("open" > 0 AND "high" > 0 AND "low" > 0 AND "close" > 0),
    ADD CONSTRAINT "daily_prices_volume_not_negative" CHECK ("volume" >= 0),
    ADD CONSTRAINT "daily_prices_high_is_highest" CHECK ("high" >= GREATEST("open", "low", "close")),
    ADD CONSTRAINT "daily_prices_low_is_lowest" CHECK ("low" <= LEAST("open", "high", "close"));
