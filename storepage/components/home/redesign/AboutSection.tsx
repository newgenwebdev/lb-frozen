import { useTranslations } from "next-intl";
import { COMPANY } from "@/lib/data/company";
import SectionHeader from "./SectionHeader";
import { CONTAINER, SECTION_IDS } from "./layout";

// About us merged with "who we supply": story + company facts, customer types, then key figures

const CUSTOMER_TYPES = [
  "restaurants",
  "steamboat",
  "cafes",
  "minimarts",
  "canteens",
  "catering",
  "resellers",
  "retail",
] as const;

// TODO: confirm figures with the business (taken from the redesign mockup)
const STATS = [
  { key: "founded", value: "2005" },
  { key: "items", value: "400+" },
  { key: "years", value: "20+" },
  { key: "clients", value: "300+" },
] as const;

export default function AboutSection() {
  const t = useTranslations("HomeRedesign.about");
  const tc = useTranslations("HomeRedesign.customers");

  const facts = [
    { label: t("facts.registeredName"), value: COMPANY.registeredName },
    { label: t("facts.registrationNo"), value: COMPANY.registrationNo },
    { label: t("facts.warehouse"), value: t("facts.warehouseValue") },
    { label: t("facts.deliveryArea"), value: t("facts.deliveryAreaValue") },
    { label: t("facts.payment"), value: t("facts.paymentValue") },
  ];

  return (
    <section id={SECTION_IDS.about} className="scroll-mt-20 bg-lb-paper py-16 lg:py-24">
      <div className={CONTAINER}>
        <SectionHeader title={t("title")} description={t("description")} />

        {/* Story (left) + company facts (right) */}
        <div className="grid gap-10 lg:grid-cols-2 lg:gap-14 items-start">
          <div className="space-y-5 max-w-[52ch]">
            <p className="text-lg leading-relaxed text-lb-navy">{t("lead")}</p>
            <p className="text-[15px] lg:text-base leading-loose text-lb-muted">{t("story1")}</p>
            <p className="text-[15px] lg:text-base leading-loose text-lb-muted">{t("story2")}</p>
          </div>

          <dl className="border-t border-lb-line">
            {facts.map((fact) => (
              <div
                key={fact.label}
                className="flex items-baseline justify-between gap-5 py-3.5 border-b border-lb-line text-[15px]"
              >
                <dt className="shrink-0 text-lb-steel">{fact.label}</dt>
                <dd className="text-right font-bold text-lb-navy">{fact.value}</dd>
              </div>
            ))}
          </dl>
        </div>

        {/* Who we supply */}
        <h3
          id={SECTION_IDS.customers}
          className="scroll-mt-24 mt-14 mb-4 text-base font-bold text-lb-navy"
        >
          {tc("title")}
        </h3>
        <ul className="flex flex-wrap gap-2.5">
          {CUSTOMER_TYPES.map((key) => (
            <li
              key={key}
              className="px-4 py-2 rounded-xs bg-white border border-lb-line text-sm text-lb-muted"
            >
              {tc(`types.${key}`)}
            </li>
          ))}
        </ul>

        {/* Key figures */}
        <dl className="mt-11 pt-7 border-t border-lb-line grid grid-cols-2 gap-6 lg:grid-cols-4">
          {STATS.map(({ key, value }) => (
            // Label is the <dt> but sits below the number visually
            <div key={key} className="flex flex-col-reverse">
              <dt className="mt-1 text-[13px] text-lb-steel">{tc(`stats.${key}`)}</dt>
              <dd className="text-3xl font-extrabold tracking-tight tabular-nums text-lb-navy">
                {value}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
