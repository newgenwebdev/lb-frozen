"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { PRODUCT_RANGE, productRangeImage } from "@/lib/data/productRange";
import PhotoFrame from "./PhotoFrame";
import SectionHeader from "./SectionHeader";
import { CONTAINER, SECTION_IDS } from "./layout";

export default function ProductRangeSection() {
  const t = useTranslations("HomeRedesign.products");

  return (
    <section id={SECTION_IDS.products} className="scroll-mt-20 bg-lb-paper py-16 lg:py-24">
      <div className={CONTAINER}>
        <SectionHeader title={t("title")} description={t("description")} />

        <ul>
          {PRODUCT_RANGE.map((item) => {
            const name = t(`items.${item.key}.name`);
            return (
              <li
                key={item.key}
                className="grid grid-cols-[72px_minmax(0,1fr)] gap-x-4 gap-y-3 py-6 border-b border-lb-line first:border-t md:grid-cols-[112px_minmax(0,1.1fr)_minmax(0,1.3fr)_auto] md:gap-x-8 md:items-center"
              >
                <PhotoFrame
                  src={productRangeImage(item)}
                  alt={name}
                  placeholder={t("photoPlaceholder")}
                  className="w-18 h-18 md:w-28 md:h-28 md:row-span-1 row-span-3"
                />

                <div>
                  <h3 className="text-lg lg:text-xl font-bold text-lb-navy">{name}</h3>
                  <p className="mt-1 text-[13px] tracking-wide text-lb-steel">
                    {t(`items.${item.key}.subtitle`)}
                  </p>
                </div>

                <p className="col-start-2 text-[15px] leading-relaxed text-lb-muted md:col-start-auto">
                  {t(`items.${item.key}.examples`)}
                </p>

                <Link
                  href={`/products?category=${encodeURIComponent(item.categoryHandle)}`}
                  className="col-start-2 justify-self-start px-4 py-2 rounded-xs border border-lb-panel-line text-sm font-medium text-lb-panel-line whitespace-nowrap hover:bg-lb-panel-line hover:text-white transition-colors md:col-start-auto"
                >
                  {t("shopNow")}
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
