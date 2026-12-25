import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Doc Editor",
  description: "Write, import and share documents",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
