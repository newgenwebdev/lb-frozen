"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { categoryImage, useProductRange } from "@/lib/useProductRange";
import PhotoFrame from "./PhotoFrame";
import SectionHeader from "./SectionHeader";
import { CONTAINER, SECTION_IDS } from "./layout";

// One row per top-level product category from the admin: photo, name, description, Shop Now
const ROW_CLASS =
  "grid grid-cols-[72px_minmax(0,1fr)] gap-x-4 gap-y-3 py-6 border-b border-lb-line first:border-t md:grid-cols-[112px_minmax(0,1.1fr)_minmax(0,1.3fr)_auto] md:gap-x-8 md:items-center";

export default function ProductRangeSection() {
  const t = useTranslations("HomeRedesign.products");
  const { categories, isLoading } = useProductRange();

  return (
    <section id={SECTION_IDS.products} className="scroll-mt-20 bg-lb-paper py-16 lg:py-24">
      <div className={CONTAINER}>
        <SectionHeader title={t("title")} description={t("description")} />

        {isLoading ? (
          <ul aria-busy>
            {[...Array(4)].map((_, i) => (
              <li key={i} className={`${ROW_CLASS} animate-pulse`}>
                <div className="w-18 h-18 md:w-28 md:h-28 row-span-3 md:row-span-1 rounded-[3px] bg-lb-line/60" />
                <div className="h-6 w-40 rounded bg-lb-line/60" />
                <div className="col-start-2 md:col-start-auto h-4 w-full rounded bg-lb-line/60" />
              </li>
            ))}
          </ul>
        ) : categories.length === 0 ? (
          <p className="py-6 border-y border-lb-line text-[15px] text-lb-muted">
            {t("empty")}{" "}
            <Link href="/products" className="text-lb-cold underline hover:no-underline">
              {t("browseAll")}
            </Link>
          </p>
        ) : (
          <ul>
            {categories.map((category) => (
              <li key={category.id} className={ROW_CLASS}>
                <PhotoFrame
                  src={categoryImage(category)}
                  alt={category.name}
                  placeholder={t("photoPlaceholder")}
                  className="w-18 h-18 md:w-28 md:h-28 row-span-3 md:row-span-1"
                />

                <h3 className="text-lg lg:text-xl font-bold text-lb-navy">{category.name}</h3>

                <p className="col-start-2 text-[15px] leading-relaxed text-lb-muted md:col-start-auto">
                  {category.description}
                </p>

                <Link
                  href={`/products?category=${encodeURIComponent(category.handle)}`}
                  className="col-start-2 justify-self-start px-4 py-2 rounded-xs border border-lb-panel-line text-sm font-medium text-lb-panel-line whitespace-nowrap hover:bg-lb-panel-line hover:text-white transition-colors md:col-start-auto"
                >
                  {t("shopNow")}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
