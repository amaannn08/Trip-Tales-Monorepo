export const theme = {
  colors: {
    bg: "#F8F7F2",
    card: "#FFFFFF",
    surface: "#EDF2EB",
    surfaceElevated: "#E7EFE6",
    border: "#DDE5DC",
    borderStrong: "#C8D5C7",
    text: "#0F3A2B",
    textSecondary: "#365347",
    muted: "#4E695D",
    accent: "#0F4633",
    accentHover: "#1F7A53",
    accentText: "#F8F7F2",
    accentSoft: "#E7EFE6",
    accentTint: "rgba(31, 122, 83, 0.12)",
    accentBorder: "rgba(31, 122, 83, 0.34)",
    pine: "#1F7A53",
    sage: "#5EB88D",
    sand: "#DFCCA8",
    sun: "#F8D57E",
    reddit: "#D93A00",
    redditText: "#AB2E00",
    redditTint: "rgba(255, 69, 0, 0.1)",
    redditBorder: "rgba(255, 69, 0, 0.3)",
    amber: "#F8D57E",
    amberText: "#784A09",
    amberTint: "rgba(248, 213, 126, 0.24)",
    amberBorder: "rgba(164, 104, 28, 0.34)",
    success: "#1F7A53",
    successText: "#0F4633",
    successTint: "rgba(31, 122, 83, 0.12)",
    successBorder: "rgba(31, 122, 83, 0.35)",
    danger: "#D92D20",
    dangerText: "#B42318",
    dangerTint: "rgba(217, 45, 32, 0.1)",
    ripple: "rgba(31, 122, 83, 0.2)",
    rippleNeutral: "rgba(15, 58, 43, 0.1)",
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    xxl: 24,
  },
  radius: {
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    pill: 999,
  },
} as const;

const MONTHS = [
  "",
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

export function formatInr(amountInr: number): string {
  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(Math.round(amountInr));
  } catch {
    return `₹${Math.round(amountInr).toLocaleString("en-IN")}`;
  }
}

export function formatInrMinor(amountMinor: number): string {
  return formatInr(Math.round(amountMinor / 100));
}

export function formatMonths(months: number[]): string {
  return months
    .filter((m) => m >= 1 && m <= 12)
    .map((m) => MONTHS[m])
    .join(", ");
}

export function formatDateShort(iso: string | null | undefined): string {
  if (!iso) return "Draft";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
