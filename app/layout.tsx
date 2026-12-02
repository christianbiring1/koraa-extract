import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Visit Tracker",
  description: "Records visitor device and location analytics.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
