import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Crossing — Card Store Enablement Platform",
  description: "Price lookup · Cloud inventory · Aggregate supply",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
