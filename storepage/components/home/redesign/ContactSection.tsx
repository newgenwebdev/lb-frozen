import { useTranslations } from "next-intl";
import { COMPANY, mapsUrl, telUrl, whatsappUrl } from "@/lib/data/company";
import QuoteForm from "./QuoteForm";
import SectionHeader from "./SectionHeader";
import { CONTAINER, SECTION_IDS } from "./layout";

// Quote request merged with contact details: form on the left, contact info on the right
const linkClass = "border-b border-lb-navy-line hover:border-lb-red transition-colors";

export default function ContactSection() {
  const t = useTranslations("HomeRedesign.contact");
  const tq = useTranslations("HomeRedesign.quote");

  return (
    <footer id={SECTION_IDS.contact} className="scroll-mt-20 bg-lb-panel text-[#F7FBFF]">
      <div className={`${CONTAINER} py-16 lg:py-24`}>
        <SectionHeader title={tq("title")} description={tq("description")} tone="dark" />

        <div className="grid gap-12 lg:grid-cols-2 lg:gap-14">
          <QuoteForm />

          {/* Contact details */}
          <dl>
            <dt className="text-[13px] text-lb-sky">{t("phone")}</dt>
            <dd className="mt-1 flex flex-wrap items-baseline gap-x-4 gap-y-1 text-base">
              <a href={telUrl()} className={linkClass}>
                {COMPANY.phone}
              </a>
              <a
                href={whatsappUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-lb-sky hover:text-white transition-colors"
              >
                WhatsApp →
              </a>
            </dd>

            <dt className="mt-6 text-[13px] text-lb-sky">{t("email")}</dt>
            <dd className="mt-1 text-base break-all">
              <a href={`mailto:${COMPANY.email}`} className={linkClass}>
                {COMPANY.email}
              </a>
            </dd>

            <dt className="mt-6 text-[13px] text-lb-sky">{t("warehouse")}</dt>
            <dd className="mt-1 text-base leading-relaxed max-w-md">
              {COMPANY.address}
              <a
                href={mapsUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="block mt-1 text-sm text-lb-sky hover:text-white transition-colors"
              >
                {t("viewOnMap")} →
              </a>
            </dd>

            <dt className="mt-6 text-[13px] text-lb-sky">{t("hours")}</dt>
            <dd className="mt-1 text-[15px] leading-relaxed text-[#E8F2FC]">
              {t("hoursOpen")}
              <br />
              {t("hoursClosed")}
            </dd>
          </dl>
        </div>
      </div>

      {/* Footer bar */}
      <div className="border-t border-lb-panel-line">
        <div
          // Bottom/right padding keeps the text clear of the floating cart button
          className={`${CONTAINER} pt-7 pb-24 md:pb-7 md:pr-28 flex flex-col gap-2 text-[13px] text-lb-sky md:flex-row md:items-center md:justify-between`}
        >
          <p>{t("copyright", { year: new Date().getFullYear() })}</p>
          <p>{t("tagline")}</p>
        </div>
      </div>
    </footer>
  );
}
