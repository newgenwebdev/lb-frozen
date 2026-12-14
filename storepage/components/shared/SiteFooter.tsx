import Link from "next/link";
import { useTranslations } from "next-intl";
import { notoSansSC } from "@/lib/fonts";
import { COMPANY, mapsUrl, telUrl, whatsappUrl } from "@/lib/data/company";

// Footer for the store pages (product, about, FAQ, policies, wishlist...).
// About / contact point at the homepage sections, which hold the current company details.
// Same company details and blue panel as the homepage footer.
const LINKS = [
  { key: "products", href: "/products" },
  { key: "about", href: "/#about" },
  { key: "delivery", href: "/delivery-details" },
  { key: "faq", href: "/faqs" },
  { key: "refund", href: "/refund-policy" },
  { key: "contact", href: "/#contact" },
] as const;

const linkClass = "border-b border-lb-navy-line hover:border-lb-red transition-colors";

export default function SiteFooter() {
  const t = useTranslations("SiteFooter");

  return (
    <footer className={`${notoSansSC.variable} font-home bg-lb-panel text-[#F7FBFF]`}>
      <div className="mx-auto w-full max-w-[1360px] px-4 sm:px-6 lg:px-8 py-12 lg:py-16 grid gap-10 md:grid-cols-2 lg:grid-cols-[1.2fr_1fr_1fr]">
        {/* Brand + links */}
        <div>
          <p className="text-lg font-bold">{COMPANY.brandName}</p>
          <p className="mt-1 text-[13px] text-lb-sky">{t("tagline")}</p>
          <nav className="mt-6 grid grid-cols-2 gap-x-6 gap-y-2.5 text-[15px] max-w-xs">
            {LINKS.map((link) => (
              <Link key={link.key} href={link.href} className="text-[#E8F2FC] hover:text-white">
                {t(`links.${link.key}`)}
              </Link>
            ))}
          </nav>
        </div>

        {/* Contact */}
        <dl>
          <dt className="text-[13px] text-lb-sky">{t("phone")}</dt>
          <dd className="mt-1 flex flex-wrap items-baseline gap-x-4 text-base">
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
          <dt className="mt-5 text-[13px] text-lb-sky">{t("email")}</dt>
          <dd className="mt-1 text-base break-all">
            <a href={`mailto:${COMPANY.email}`} className={linkClass}>
              {COMPANY.email}
            </a>
          </dd>
        </dl>

        {/* Warehouse + hours */}
        <dl>
          <dt className="text-[13px] text-lb-sky">{t("warehouse")}</dt>
          <dd className="mt-1 text-[15px] leading-relaxed">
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
          <dt className="mt-5 text-[13px] text-lb-sky">{t("hours")}</dt>
          <dd className="mt-1 text-[15px] leading-relaxed text-[#E8F2FC]">
            {t("hoursOpen")}
            <br />
            {t("hoursClosed")}
          </dd>
        </dl>
      </div>

      <div className="border-t border-lb-panel-line">
        <div className="mx-auto w-full max-w-[1360px] px-4 sm:px-6 lg:px-8 py-6 flex flex-col gap-2 text-[13px] text-lb-sky md:flex-row md:items-center md:justify-between">
          <p>{t("copyright", { year: new Date().getFullYear() })}</p>
          <p>{t("company")}</p>
        </div>
      </div>
    </footer>
  );
}
