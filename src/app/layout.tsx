import type { Metadata } from "next";
import { Manrope, Plus_Jakarta_Sans } from "next/font/google";
import { AppFrame } from "@/components/layout/AppFrame";
import { AuthProvider } from "@/lib/auth";
import { LumenProvider } from "@/lib/store";
import "./globals.css";

const body = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  weight: ["400", "500", "600", "700"],
});

const display = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  weight: ["500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "Lumen — Personal development advisor",
  description:
    "Goals, objectives, targets, and daily actions in one personal advisor system.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${body.variable} ${display.variable} h-full`}>
      <body className="min-h-full antialiased">
        <AuthProvider>
          <LumenProvider>
            <AppFrame>{children}</AppFrame>
          </LumenProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
