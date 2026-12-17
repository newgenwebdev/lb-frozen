"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { ChevronDown } from "lucide-react";
import ProtectedNavbar from "@/components/layout/ProtectedNavbar";
import SiteFooter from "@/components/shared/SiteFooter";
import Breadcrumb from "@/components/shared/Breadcrumb";

type FAQItemConfig =
  | { id: string; type: "paragraph" }
  | { id: string; type: "numbered"; itemKeys: string[] }
  | { id: string; type: "mixed"; hasIntro?: boolean; itemKeys: string[]; hasOutro?: boolean };

type FAQSectionConfig = {
  id: string;
  items: FAQItemConfig[];
};

const FAQ_SECTIONS: FAQSectionConfig[] = [
  {
    id: "general",
    items: [
      { id: "condition", type: "paragraph" },
      { id: "storage", type: "paragraph" },
      { id: "outOfStock", type: "paragraph" },
      { id: "privacy", type: "paragraph" },
      { id: "checkoutError", type: "numbered", itemKeys: ["i1", "i2", "i3"] },
    ],
  },
  {
    id: "payment",
    items: [
      { id: "methods", type: "mixed", hasIntro: true, itemKeys: ["i1", "i2", "i3"] },
      { id: "unsuccessful", type: "mixed", hasIntro: true, itemKeys: ["i1", "i2", "i3"], hasOutro: true },
    ],
  },
];

export default function FaqsPage(): React.JSX.Element {
  const t = useTranslations("FaqPage");
  const tBreadcrumb = useTranslations("Breadcrumb");
  const [openKey, setOpenKey] = useState<string | null>(null);

  const toggle = (key: string): void => {
    setOpenKey((prev) => (prev === key ? null : key));
  };

  const td = (key: string) => t(key as Parameters<typeof t>[0]);

  const renderAnswer = (sectionId: string, item: FAQItemConfig): React.JSX.Element => {
    const base = `sections.${sectionId}.items.${item.id}`;
    switch (item.type) {
      case "paragraph":
        return (
          <p className="text-sm text-lb-muted leading-relaxed">
            {td(`${base}.a`)}
          </p>
        );
      case "numbered":
        return (
          <ol className="space-y-1.5 text-sm text-lb-muted leading-relaxed list-decimal list-inside">
            {item.itemKeys.map((k) => (
              <li key={k}>{td(`${base}.items.${k}`)}</li>
            ))}
          </ol>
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

      {/* Breadcrumb */}
      <div className="bg-white px-4 lg:px-6 pt-4">
        <Breadcrumb
          items={[
            { label: tBreadcrumb("home"), href: "/" },
            { label: t("breadcrumb") },
          ]}
        />
      </div>

      {/* Hero */}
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

      {/* FAQ Sections */}
      <div className="px-4 lg:px-6 py-10 lg:py-16">
        <div className="max-w-3xl mx-auto space-y-10">
          {FAQ_SECTIONS.map((section) => (
            <div key={section.id}>
              {/* Section header */}
              <p className="text-xs font-medium tracking-wide text-lb-navy uppercase mb-4 pb-3 border-b border-lb-line">
                {td(`sections.${section.id}.title`)}
              </p>

              {/* Accordion items */}
              <div className="divide-y divide-lb-line">
                {section.items.map((item) => {
                  const key = `${section.id}-${item.id}`;
                  const isOpen = openKey === key;

                  return (
                    <div key={key}>
                      {/* Trigger */}
                      <button
                        type="button"
                        onClick={() => toggle(key)}
                        className="w-full flex items-start justify-between gap-4 py-4 text-left cursor-pointer"
                        aria-expanded={isOpen}
                      >
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-lb-navy">
                            {td(`sections.${section.id}.items.${item.id}.q`)}
                          </p>
                        </div>
                        <ChevronDown
                          className={`w-4 h-4 text-lb-steel shrink-0 mt-0.5 transition-transform duration-300 ${
                            isOpen ? "rotate-180" : ""
                          }`}
                        />
                      </button>

                      {/* Body: grid-rows accordion */}
                      <div
                        className={`grid transition-[grid-template-rows] duration-300 ease-in-out ${
                          isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                        }`}
                      >
                        <div className="overflow-hidden">
                          <div className="pb-5">
                            {renderAnswer(section.id, item)}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      <SiteFooter />
    </div>
  );
}
