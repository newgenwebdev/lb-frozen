import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import "./globals.css";
import { htmlLang } from "@/i18n/config";
import { SITE_URL } from "@/lib/seo/site";
import { notoSansSC } from "@/lib/fonts";
import { AuthProvider } from "@/lib/AuthContext";
import { CartProvider } from "@/lib/CartContext";
import { WishlistProvider } from "@/lib/WishlistContext";
import { ToastProvider } from "@/components/ui/toast";
import { QueryProvider } from "@/lib/providers/QueryProvider";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

// Title and description follow the visitor's language (texts in messages/*.json, "Metadata")
export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const t = await getTranslations("Metadata");
  const title = t("title");
  const description = t("description");

  return {
    metadataBase: new URL(SITE_URL),
    title: { default: title, template: `%s | ${t("siteName")}` },
    description,
    applicationName: t("siteName"),
    openGraph: {
      type: "website",
      siteName: t("siteName"),
      title,
      description,
      url: "/",
      locale: locale === "zh" ? "zh_CN" : "en_MY",
    },
    twitter: { card: "summary_large_image", title, description },
    icons: {
      icon: "/lb-logo.png",
      apple: "/lb-logo.png",
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await getLocale();

  return (
    <html lang={htmlLang[locale]}>
      <body
        className={`${inter.variable} ${notoSansSC.variable} font-home antialiased`}
      >
        <NextIntlClientProvider>
          <QueryProvider>
            <AuthProvider>
              <CartProvider>
                <WishlistProvider>
                  <ToastProvider>
                    {children}
                  </ToastProvider>
                </WishlistProvider>
              </CartProvider>
            </AuthProvider>
          </QueryProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
