import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Quetta District Record Room",
  description:
    "File register and section office work for the Deputy Commissioner office, Quetta. Works on phone and tablet.",
  applicationName: "Record Room Quetta",
};

// The viewport-fit=cover plus themeColor is what makes the layout sit inside
// the phone notch instead of hiding under it.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
  themeColor: "#0f6b4f",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-dvh bg-paper text-ink antialiased">{children}</body>
    </html>
  );
}
