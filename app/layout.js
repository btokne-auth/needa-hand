import "./globals.css";

export const metadata = {
  title: "Needa Hand",
  description: "Hire AI agents that can prove it.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
