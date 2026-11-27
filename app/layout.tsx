
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ShuttleMate | Badminton Court Booking",
  description:
    "Find and explore badminton courts with ShuttleMate.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
