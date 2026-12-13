import type { Metadata } from "next";
import "./globals.css";
import { AppProvider } from "@/components/store";

export const metadata: Metadata = {
  title: "Daylight",
  description: "Plan your day, keep your streaks.",
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AppProvider>{children}</AppProvider>
      </body>
    </html>
  );
}
