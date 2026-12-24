import type { Metadata } from "next";
import "./globals.css";
import { WalletProvider } from "@/context/WalletContext";
import { AppShell } from "@/components/AppShell";

export const metadata: Metadata = {
  title: "CampusCred — Testnet Student Micro-Lending Protocol",
  description:
    "Consent-based off-chain student verification paired with transparent EVM testnet stablecoin lending.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="font-sans antialiased">
        <WalletProvider>
          <AppShell>{children}</AppShell>
        </WalletProvider>
      </body>
    </html>
  );
}
