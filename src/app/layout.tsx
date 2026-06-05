import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "SWD-Ł | System Wspomagania Działań Łączności",
    template: "%s | SWD-Ł",
  },
  description:
    "System Wspomagania Działań Łączności dla jednostek i użytkowników korzystających z kanałów komunikatów.",
  applicationName: "SWD-Ł",
  keywords: [
    "SWD-Ł",
    "łączność",
    "komunikaty",
    "kanały",
    "powiaty",
    "system wspomagania działań",
  ],
  authors: [{ name: "SWD-Ł" }],
  creator: "SWD-Ł",
  publisher: "SWD-Ł",
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pl">
      <body>{children}</body>
    </html>
  );
}
