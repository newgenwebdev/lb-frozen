"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { ChevronDown } from "lucide-react";
import ProtectedNavbar from "@/components/layout/ProtectedNavbar";
import SiteFooter from "@/components/shared/SiteFooter";
import Breadcrumb from "@/components/shared/Breadcrumb";

type RefundItemConfig =
  | { id: string; type: "paragraph" }
  | { id: string; type: "mixed"; hasIntro?: boolean; itemKeys: string[]; hasOutro?: boolean };

const REFUND_ITEMS: RefundItemConfig[] = [
  { id: "cancel", type: "paragraph" },
  { id: "return", type: "paragraph" },
  { id: "exchange", type: "paragraph" },
  { id: "cashRefund", type: "paragraph" },
  { id: "defective", type: "mixed", hasIntro: true, itemKeys: ["i1", "i2", "i3", "i4"], hasOutro: true },
];

export default function RefundPolicyPage(): React.JSX.Element {
  const t = useTranslations("RefundPage");
  const tBreadcrumb = useTranslations("Breadcrumb");
  const [openKey, setOpenKey] = useState<string | null>(null);

  const toggle = (key: string): void => {
    setOpenKey((prev) => (prev === key ? null : key));
  };

  const td = (key: string) => t(key as Parameters<typeof t>[0]);

  const renderAnswer = (item: RefundItemConfig): React.JSX.Element => {
    const base = `items.${item.id}`;
    switch (item.type) {
      case "paragraph":
        return (
          <p className="text-sm text-lb-muted leading-relaxed">
            {td(`${base}.a`)}
          </p>
        );
      case "mixed":
        return (
          <div className="space-y-2 text-sm text-lb-muted leading-relaxed">
            {item.hasIntro && <p>{td(`${base}.intro`)}</p>}
            <ul className="space-y-1.5 list-disc list-inside">
              {item.itemKeys.map((k) => (
                <li key={k}>{td(`${base}.items.${k}`)}</li>
              ))}
            </ul>
            {item.hasOutro && <p>{td(`${base}.outro`)}</p>}
          </div>
        );
    }
  };

  return (
    <div className="min-h-screen bg-lb-paper">
      <ProtectedNavbar />

      <div className="bg-white px-4 lg:px-6 pt-4">
        <Breadcrumb
          items={[
            { label: tBreadcrumb("home"), href: "/" },
            { label: t("breadcrumb") },
          ]}
        />
      </div>

      <div className="bg-white px-4 lg:px-6 py-10 lg:py-16">
        <div className="max-w-3xl mx-auto text-center">
          <p className="text-lb-red text-sm font-semibold tracking-wider uppercase mb-3">
            {t("eyebrow")}
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold text-lb-navy tracking-tight mb-4">
            {t("title")}
          </h1>
        </div>
      </div>

      <div className="px-4 lg:px-6 py-10 lg:py-16">
        <div className="max-w-3xl mx-auto">
          <div className="divide-y divide-lb-line">
            {REFUND_ITEMS.map((item) => {
              const key = item.id;
              const isOpen = openKey === key;

              return (
                <div key={key}>
                  <button
                    type="button"
                    onClick={() => toggle(key)}
                    className="w-full flex items-start justify-between gap-4 py-4 text-left cursor-pointer"
                    aria-expanded={isOpen}
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-lb-navy">
                        {td(`items.${item.id}.q`)}
                      </p>
                    </div>
                    <ChevronDown
                      className={`w-4 h-4 text-lb-steel shrink-0 mt-0.5 transition-transform duration-300 ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  <div
                    className={`grid transition-[grid-template-rows] duration-300 ease-in-out ${
                      isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                    }`}
                  >
                    <div className="overflow-hidden">
                      <div className="pb-5">{renderAnswer(item)}</div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <SiteFooter />
    </div>
  );
}
