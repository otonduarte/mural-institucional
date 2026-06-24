import type { Metadata } from "next";
import { Montserrat } from "next/font/google";
import "./globals.css";
import LoginGuard from "@/components/layout/LoginGuard";

const montserrat = Montserrat({
  variable: "--font-montserrat",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Programa Presença | Mural Colaborativo",
  description: "Mural Colaborativo Institucional do Programa Presença",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" className={`${montserrat.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <LoginGuard>{children}</LoginGuard>
      </body>
    </html>
  );
}
