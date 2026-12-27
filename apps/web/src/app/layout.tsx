import "@fontsource-variable/dm-sans";
import "@fontsource/dm-serif-display";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import "./site.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-jakarta",
  display: "swap",
});

export const metadata = { title: "Trip Tales" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={jakarta.variable}>
      <body>{children}</body>
    </html>
  );
}
