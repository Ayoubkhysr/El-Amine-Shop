export function formatPrice(
  amount: number,
  currency: string = "TND",
  locale: string = "fr-TN"
): string {
  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      minimumFractionDigits: currency === "TND" ? 3 : 2,
      maximumFractionDigits: currency === "TND" ? 3 : 2,
    }).format(amount);
  } catch {
    return `${amount.toFixed(currency === "TND" ? 3 : 2)} ${currency}`;
  }
}

export function formatDate(dateInput: string | Date, locale: string = "fr-TN"): string {
  const date = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  return new Intl.DateTimeFormat(locale, {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(date);
}
