import "@fontsource-variable/dm-sans";
import "@fontsource/dm-serif-display";
import "./globals.css";
import "./site.css";
export const metadata = { title: "Trip Tales" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
