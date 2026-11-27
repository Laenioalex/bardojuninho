import type { Metadata, Viewport } from "next";
import { Barlow_Condensed, Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const barlow = Barlow_Condensed({ subsets: ["latin"], weight: ["500", "600", "700", "800"], variable: "--font-barlow" });

export const metadata: Metadata = {
  title: { default: "Bar do Juninho · Rio Maina, Criciúma", template: "%s · Bar do Juninho" },
  description: "Espetinho, espetipão, hambúrguer, porções, janta e bebida gelada no Rio Maina, em Criciúma (SC). Sinuca, bocha de carpete e reservas para a turma. E o time Bar do Juninho FC.",
  icons: { icon: "/escudo.jpeg", apple: "/escudo.jpeg" },
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = { themeColor: "#0a0a0c" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${inter.variable} ${barlow.variable}`}>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
