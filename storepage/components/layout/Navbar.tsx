"use client";

// Minimal header for the auth flow pages (OTP, reset password): brand + language toggle,
// in the homepage header style.
import Image from "next/image";
import Link from "next/link";
import { useTranslations } from "next-intl";
import LanguageSwitcher from "@/components/layout/LanguageSwitcher";
import { COMPANY } from "@/lib/data/company";

export default function Navbar() {
  const t = useTranslations("HomeRedesign.header");

  return (
    <header className="bg-lb-paper border-b border-lb-line">
      <div className="mx-auto w-full max-w-[1360px] px-4 sm:px-6 lg:px-8 h-16 lg:h-20 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-3">
          <Image
            src="/lb-logo.png"
            alt={t("logoAlt")}
            width={72}
            height={48}
            priority
            className="h-9 lg:h-11 w-auto"
          />
          <span className="flex flex-col leading-tight">
            <span className="text-sm lg:text-base font-bold text-lb-navy">{COMPANY.brandName}</span>
            <span className="text-[11px] lg:text-xs text-lb-steel tracking-wide">
              {t("brandSubtitle")}
            </span>
          </span>
        </Link>
        <LanguageSwitcher variant="toggle" />
      </div>
    </header>
  );
}
