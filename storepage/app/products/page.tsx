"use client";

import { Suspense } from "react";
import { useTranslations } from "next-intl";
import { SearchResultsContent } from "@/components/shared/SearchResultsContent";
import SiteFooter from "@/components/shared/SiteFooter";

export default function ProductsPage() {
  const t = useTranslations("Listing");

  return (
    <Suspense fallback={
      <div className="min-h-screen bg-lb-paper">
        <div className="container mx-auto px-6 py-8">
          <p className="text-lb-muted">{t("loadingProducts")}</p>
        </div>
      </div>
    }>
      <SearchResultsContent />
      <SiteFooter />
    </Suspense>
  );
}
