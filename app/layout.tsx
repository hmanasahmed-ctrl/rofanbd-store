import type { Metadata } from "next";
import { Hind_Siliguri } from "next/font/google";
import "./globals.css";

const hindSiliguri = Hind_Siliguri({
  subsets: ["bengali", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-hind-siliguri",
});

export const metadata: Metadata = {
  title: "RuFaAn BD",
  description: "পোশাক, কিডস কালেকশন, ইলেকট্রনিক্স ও গ্যাজেটের অনলাইন শপ",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="bn" className={hindSiliguri.variable}>
      <body className={`${hindSiliguri.className} antialiased bg-[#f8f6f2] text-neutral-900`}>
        {children}
      </body>
    </html>
  );
}