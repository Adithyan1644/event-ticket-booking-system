/**
 * Formats ticket price in JetBrains Mono style ($145 or $125.50).
 */
export function formatCurrency(amount: number): string {
  const isWhole = Number.isInteger(amount);
  return `$${isWhole ? amount.toString() : amount.toFixed(2)}`;
}

/**
 * Formats ISO date string into STAGEPASS box-office style: "DEC 18, 2026 · 20:00".
 */
export function formatBoxOfficeDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;

  const month = date.toLocaleString('en-US', { month: 'short' }).toUpperCase();
  const day = String(date.getDate()).padStart(2, '0');
  const year = date.getFullYear();
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');

  return `${month} ${day}, ${year} · ${hours}:${minutes}`;
}

export function formatCategoryLabel(category: string): string {
  if (!category) return '';
  return category.charAt(0).toUpperCase() + category.slice(1).toLowerCase();
}
