"use client";

import { Suspense } from "react";
import { useTranslations } from "next-intl";
import ProtectedNavbar from "@/components/layout/ProtectedNavbar";
import { SearchResultsContent } from "@/components/shared/SearchResultsContent";
import SiteFooter from "@/components/shared/SiteFooter";

export default function SearchResultsPage() {
  const t = useTranslations("Listing");

  return (
    <Suspense fallback={
      <div className="min-h-screen bg-lb-paper">
        <ProtectedNavbar />
        <div className="container mx-auto px-6 py-8">
          <p className="text-lb-muted">{t("loadingResults")}</p>
        </div>
      </div>
    }>
      <SearchResultsContent />
      <SiteFooter />
    </Suspense>
  );
}
