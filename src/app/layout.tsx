import type { Metadata } from "next";
import localFont from "next/font/local";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const shohidShafkatSamir = localFont({
  src: [
    {
      path: "../../public/fonts/shohid-shafkat-samir.ttf",
      weight: "400",
      style: "normal",
    },
    {
      path: "../../public/fonts/shohid-shafkat-samir-italic.ttf",
      weight: "400",
      style: "italic",
    },
  ],
  variable: "--font-shohid",
  display: "swap",
  declarations: [
    {
      prop: "unicode-range",
      value: "U+0980-09FF, U+200C-200D, U+25CC",
    },
  ],
});

const kalpurush = localFont({
  src: [
    {
      path: "../../public/fonts/kalpurush.ttf",
      weight: "400",
      style: "normal",
    },
  ],
  variable: "--font-kalpurush",
  display: "swap",
  declarations: [
    {
      prop: "unicode-range",
      value: "U+0980-09FF, U+200C-200D, U+25CC",
    },
  ],
});

export const metadata: Metadata = {
  title: "আল - ইফাদা কো-অপারেটিভ সেভিংস | Al-Ifada Co-operative Savings",
  description:
    "সম্পূর্ণ শরীয়াহভিত্তিক, সুদমুক্ত, সেবামূলক সমবায় আর্থিক প্রতিষ্ঠান। সঞ্চয় • সহযোগিতা • সমৃদ্ধি।",
  icons: {
    icon: "/brand/bengali_cooperative_savings_emblem.png",
    apple: "/brand/bengali_cooperative_savings_emblem.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="bn" className={`${inter.variable} ${shohidShafkatSamir.variable} ${kalpurush.variable}`}>
      <body className="min-h-screen flex flex-col font-body text-acs-slate-900 bg-acs-paper antialiased">
        {children}
      </body>
    </html>
  );
}
