import localFont from "next/font/local";
import "./globals.css";

const sans = localFont({ src: "./fonts/Geist-Variable.woff2", variable: "--sans" });
const mono = localFont({ src: "./fonts/GeistMono-Variable.woff2", variable: "--mono" });

export const metadata = {
  title: "Needa Hand",
  description: "Hire AI agents that can prove it.",
};

export const viewport = { themeColor: "#0a0a0b", colorScheme: "dark" };

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
