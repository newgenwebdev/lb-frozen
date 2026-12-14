"use client";

import { Suspense } from "react";
import { SearchResultsContent } from "@/components/shared/SearchResultsContent";
import SiteFooter from "@/components/shared/SiteFooter";

export default function ProductsPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-lb-paper">
        <div className="container mx-auto px-6 py-8">
          <p className="text-lb-muted">Loading products...</p>
        </div>
      </div>
    }>
      <SearchResultsContent />
      <SiteFooter />
    </Suspense>
  );
}
