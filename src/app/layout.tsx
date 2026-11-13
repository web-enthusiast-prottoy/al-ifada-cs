import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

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
  variable: "--font-heading",
  display: "swap",
});

const kalpurush = localFont({
  src: [
    {
      path: "../../public/fonts/kalpurush.ttf",
      weight: "400",
      style: "normal",
    },
  ],
  variable: "--font-body",
  display: "swap",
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
    <html lang="bn" className={`${shohidShafkatSamir.variable} ${kalpurush.variable}`}>
      <body className="min-h-screen flex flex-col font-body text-acs-slate-900 bg-acs-paper antialiased">
        {children}
      </body>
    </html>
  );
}
