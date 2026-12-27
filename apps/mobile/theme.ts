export const theme = {
  colors: {
    bg: "#09090B",
    card: "#121217",
    surface: "#18181F",
    surfaceElevated: "#1F1F28",
    border: "#23232D",
    borderStrong: "#323242",
    text: "#F4F4F6",
    textSecondary: "#D4D4D8",
    muted: "#A1A1AA",
    accent: "#F97316",
    accentHover: "#FB923C",
    accentText: "#09090B",
    accentTint: "rgba(249, 115, 22, 0.14)",
    accentBorder: "rgba(249, 115, 22, 0.34)",
    reddit: "#FF4500",
    redditText: "#FF7A4D",
    redditTint: "rgba(255, 69, 0, 0.14)",
    redditBorder: "rgba(255, 69, 0, 0.38)",
    amber: "#F59E0B",
    amberText: "#FBBF24",
    amberTint: "rgba(245, 158, 11, 0.14)",
    amberBorder: "rgba(245, 158, 11, 0.38)",
    success: "#22C55E",
    successText: "#4ADE80",
    successTint: "rgba(34, 197, 94, 0.14)",
    successBorder: "rgba(34, 197, 94, 0.35)",
    danger: "#EF4444",
    dangerText: "#FCA5A5",
    dangerTint: "rgba(239, 68, 68, 0.14)",
    ripple: "rgba(249, 115, 22, 0.2)",
    rippleNeutral: "rgba(255, 255, 255, 0.1)",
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
