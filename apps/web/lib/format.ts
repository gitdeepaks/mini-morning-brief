const rupees = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" });
// The API's dates have no time, so they are read and written in UTC.
const fullDate = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const dayAndMonth = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

export function formatPrice(paise: number): string {
  return rupees.format(paise / 100);
}

export function formatDate(isoDate: string): string {
  return fullDate.format(new Date(isoDate));
}

export function formatDayAndMonth(isoDate: string): string {
  return dayAndMonth.format(new Date(isoDate));
}

// The API sends "3.20", "-6.40" or "0.00", already rounded.
export function formatChange(changePercent: string): string {
  if (changePercent.startsWith("-")) return `−${changePercent.slice(1)}%`;
  return changePercent === "0.00" ? "0.00%" : `+${changePercent}%`;
}
