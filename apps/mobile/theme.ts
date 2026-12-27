export const theme = {
  colors: {
    forest: "#123F36",
    primary: "#237B62",
    mint: "#E2F2E9",
    sea: "#67B99A",
    bg: "#F7F8F2",
    card: "#FFFFFF",
    surface: "#F0F4EE",
    surfaceElevated: "#E2F2E9",
    border: "#DCE5DD",
    borderStrong: "#C5D4C8",
    text: "#123F36",
    textSecondary: "#365347",
    muted: "#536B60",
    accent: "#237B62",
    accentHover: "#237B62",
    accentText: "#FFFFFF",
    accentSoft: "#E2F2E9",
    accentTint: "#E2F2E9",
    accentBorder: "rgba(103, 185, 154, 0.45)",
    pine: "#237B62",
    sage: "#67B99A",
    sand: "#E6D9BE",
    sun: "#F8D789",
    reddit: "#D93A00",
    redditText: "#536B60",
    redditTint: "#F0F4EE",
    redditBorder: "#DCE5DD",
    amber: "#F8D789",
    amberText: "#765121",
    amberTint: "#FFF2D9",
    amberBorder: "#EFD3A5",
    success: "#237B62",
    successText: "#123F36",
    successTint: "#E2F2E9",
    successBorder: "rgba(103, 185, 154, 0.45)",
    danger: "#D92D20",
    dangerText: "#B42318",
    dangerTint: "rgba(217, 45, 32, 0.1)",
    glass: "rgba(247, 248, 242, 0.94)",
    glassBorder: "#DCE5DD",
    ripple: "rgba(35, 123, 98, 0.18)",
    rippleNeutral: "rgba(18, 63, 54, 0.08)",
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
    md: 14,
    lg: 20,
    xl: 24,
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
