"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import ProtectedNavbar from "@/components/layout/ProtectedNavbar";
import SiteFooter from "@/components/shared/SiteFooter";
import { useToast } from "@/components/ui/toast";
import Breadcrumb from "@/components/shared/Breadcrumb";
import {
  Send,
  Phone,
  Mail,
  Home,
  ArrowRight,
  MessageCircle,
  Copy,
} from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

const BUSINESS_EMAIL = "lbfrozenweb@gmail.com";
const BUSINESS_PHONE = "03-62772009";
const BUSINESS_ADDRESS =
  "No 19 JLN TAGO 6, TMN PERINDUSTRIAN TAGO, SRI DAMANSARA, 52200 KL";

export default function ContactUsPage() {
  const t = useTranslations("ContactPage");
  const tBreadcrumb = useTranslations("Breadcrumb");
  const { showToast } = useToast();
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    orderId: "",
    subject: "",
    message: "",
  });

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!form.name || !form.email || !form.message) {
      showToast(t("toast.requiredFields"), "info");
      return;
    }

    setSubmitting(true);
    const subject = encodeURIComponent(
      form.subject || t("mailto.defaultSubject", { name: form.name })
    );
    const bodyLines = [
      t("mailto.name", { value: form.name }),
      t("mailto.email", { value: form.email }),
      form.phone ? t("mailto.phone", { value: form.phone }) : null,
      form.orderId ? t("mailto.orderId", { value: form.orderId }) : null,
      "",
      form.message,
    ].filter(Boolean);
    const body = encodeURIComponent(bodyLines.join("\n"));

    window.location.href = `mailto:${BUSINESS_EMAIL}?subject=${subject}&body=${body}`;

    setTimeout(() => {
      showToast(t("toast.openingEmail"), "success");
      setSubmitting(false);
    }, 400);
  };

  const inputClass =
    "w-full px-4 py-3 bg-lb-paper rounded-xs text-sm text-lb-navy placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-lb-panel";
  const labelClass = "block text-sm font-medium text-lb-muted mb-1.5";

  return (
    <div className="min-h-screen bg-white">
      <ProtectedNavbar />

      <div className="mx-auto px-4 lg:px-6 pt-4 lg:pt-6">
        <Breadcrumb
          className="flex items-center gap-2 text-xs sm:text-sm text-lb-muted"
          items={[
            { label: tBreadcrumb("home"), href: "/" },
            { label: t("breadcrumb") },
          ]}
        />
      </div>

      {/* Hero */}
      <div className="px-4 lg:px-6 py-10 lg:py-16 text-center">
        <p className="text-lb-red text-sm font-semibold tracking-wider uppercase mb-3">
          {t("eyebrow")}
        </p>
        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-lb-navy leading-tight max-w-3xl mx-auto">
          {t("title")}
        </h1>
      </div>

      {/* Form + Map */}
      <div className="px-4 lg:px-6 pb-12 lg:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="name" className={labelClass}>
                  {t("form.nameLabel")}
                </label>
                <input
                  id="name"
                  name="name"
                  type="text"
                  required
                  value={form.name}
                  onChange={handleChange}
                  placeholder={t("form.namePlaceholder")}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="email" className={labelClass}>
                  {t("form.emailLabel")}
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  value={form.email}
                  onChange={handleChange}
                  placeholder={t("form.emailPlaceholder")}
                  className={inputClass}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="phone" className={labelClass}>
                  {t("form.phoneLabel")}
                </label>
                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  value={form.phone}
                  onChange={handleChange}
                  placeholder={t("form.phonePlaceholder")}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="orderId" className={labelClass}>
                  {t("form.orderIdLabel")}
                </label>
                <input
                  id="orderId"
                  name="orderId"
                  type="text"
                  value={form.orderId}
                  onChange={handleChange}
                  placeholder={t("form.orderIdPlaceholder")}
                  className={inputClass}
                />
              </div>
            </div>

            <div>
              <label htmlFor="subject" className={labelClass}>
                {t("form.subjectLabel")}
              </label>
              <input
                id="subject"
                name="subject"
                type="text"
                value={form.subject}
                onChange={handleChange}
                placeholder={t("form.subjectPlaceholder")}
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="message" className={labelClass}>
                {t("form.messageLabel")}
              </label>
              <textarea
                id="message"
                name="message"
                required
                rows={5}
                value={form.message}
                onChange={handleChange}
                placeholder={t("form.messagePlaceholder")}
                className={`${inputClass} resize-none`}
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 bg-lb-red text-white px-6 py-3 rounded-xs font-semibold hover:bg-lb-red-dark transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {submitting ? t("form.sending") : t("form.submit")}
              {!submitting && <Send className="w-4 h-4" />}
            </button>
          </form>

          <div className="space-y-4 lg:space-y-0">
            {/* Support Hours — inline on mobile/tablet, overlay on lg+ */}
            <div className="rounded-xs bg-lb-panel p-5 text-white shadow-xl lg:hidden">
              <h3 className="text-lg font-bold mb-3">{t("hours.title")}</h3>
              <div className="space-y-2.5">
                <div className="flex justify-between items-center pb-2.5 border-b border-white/20">
                  <span className="text-sm">{t("hours.weekdays")}</span>
                  <span className="text-sm font-medium">9:00 – 18:00</span>
                </div>
                <div className="flex justify-between items-center pb-2.5 border-b border-white/20">
                  <span className="text-sm">{t("hours.saturday")}</span>
                  <span className="text-sm font-medium">9:00 – 14:00</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm">{t("hours.sunday")}</span>
                  <span className="text-sm font-medium">{t("hours.closed")}</span>
                </div>
              </div>
            </div>

            {/* Map */}
            <div className="bg-white rounded-xs overflow-hidden border border-lb-line shadow-sm">
              <div className="relative aspect-video lg:aspect-auto lg:h-[420px] w-full">
                <iframe
                  title={t("map.iframeTitle")}
                  src={`https://www.google.com/maps?q=${encodeURIComponent(
                    BUSINESS_ADDRESS
                  )}&output=embed`}
                  width="100%"
                  height="100%"
                  style={{ border: 0 }}
                  allowFullScreen
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
                <div className="hidden lg:block absolute top-4 right-4 w-72 rounded-xs bg-lb-panel p-5 text-white shadow-xl">
                  <h3 className="text-lg font-bold mb-3">{t("hours.title")}</h3>
                  <div className="space-y-2.5">
                    <div className="flex justify-between items-center pb-2.5 border-b border-white/20">
                      <span className="text-sm">{t("hours.weekdays")}</span>
                      <span className="text-sm font-medium">9:00 – 18:00</span>
                    </div>
                    <div className="flex justify-between items-center pb-2.5 border-b border-white/20">
                      <span className="text-sm">{t("hours.saturday")}</span>
                      <span className="text-sm font-medium">9:00 – 14:00</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm">{t("hours.sunday")}</span>
                      <span className="text-sm font-medium">{t("hours.closed")}</span>
                    </div>
                  </div>
                </div>
              </div>
              <div className="p-5">
                <p className="text-sm font-semibold text-lb-navy mb-1">
                  LB Frozen Food Marketing Sdn. Bhd.
                </p>
                <p className="text-xs text-lb-muted mb-3 leading-relaxed">
                  {BUSINESS_ADDRESS}
                </p>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                    BUSINESS_ADDRESS
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-sm font-medium text-lb-panel hover:text-lb-navy-deep"
                >
                  {t("map.getDirections")}
                  <ArrowRight className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Contact info cards */}
      <div className="px-4 lg:px-6 pb-12 lg:pb-20">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 lg:gap-6">
          <Popover>
            <PopoverTrigger asChild>
              <button
                type="button"
                className="bg-lb-paper rounded-xs p-8 text-center hover:shadow-md transition-shadow w-full"
              >
                <div className="w-14 h-14 rounded-full bg-lb-red flex items-center justify-center mx-auto mb-4">
                  <Phone className="w-6 h-6 text-white" />
                </div>
                <p className="text-lg font-bold text-lb-navy mb-3">
                  {t("cards.callWhatsapp")}
                </p>
                <p className="text-sm text-lb-muted">{BUSINESS_PHONE}</p>
              </button>
            </PopoverTrigger>
            <PopoverContent className="w-56 p-2" align="center">
              <a
                href={`tel:${BUSINESS_PHONE.replace(/[^0-9]/g, "")}`}
                className="flex items-center gap-3 px-3 py-2.5 rounded-xs hover:bg-lb-paper transition-colors"
              >
                <div className="w-8 h-8 rounded-full bg-lb-red flex items-center justify-center">
                  <Phone className="w-4 h-4 text-white" />
                </div>
                <span className="text-sm font-medium text-lb-navy">{t("cards.call")}</span>
              </a>
              <a
                href={`https://wa.me/6${BUSINESS_PHONE.replace(/[^0-9]/g, "")}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 px-3 py-2.5 rounded-xs hover:bg-lb-paper transition-colors"
              >
                <div className="w-8 h-8 rounded-full bg-[#25D366] flex items-center justify-center">
                  <MessageCircle className="w-4 h-4 text-white" />
                </div>
                <span className="text-sm font-medium text-lb-navy">
                  WhatsApp
                </span>
              </a>
            </PopoverContent>
          </Popover>

          <Popover>
            <PopoverTrigger asChild>
              <button
                type="button"
                className="bg-lb-paper rounded-xs p-8 text-center hover:shadow-md transition-shadow w-full"
              >
                <div className="w-14 h-14 rounded-full bg-lb-panel flex items-center justify-center mx-auto mb-4">
                  <Mail className="w-6 h-6 text-white" />
                </div>
                <p className="text-lg font-bold text-lb-navy mb-3">{t("cards.emailUs")}</p>
                <p className="text-sm text-lb-muted break-all">
                  {BUSINESS_EMAIL}
                </p>
              </button>
            </PopoverTrigger>
            <PopoverContent className="w-56 p-2" align="center">
              <a
                href={`mailto:${BUSINESS_EMAIL}`}
                className="flex items-center gap-3 px-3 py-2.5 rounded-xs hover:bg-lb-paper transition-colors"
              >
                <div className="w-8 h-8 rounded-full bg-lb-panel flex items-center justify-center">
                  <Mail className="w-4 h-4 text-white" />
                </div>
                <span className="text-sm font-medium text-lb-navy">
                  {t("cards.mailApp")}
                </span>
              </a>
              <a
                href={`https://mail.google.com/mail/?view=cm&fs=1&to=${BUSINESS_EMAIL}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 px-3 py-2.5 rounded-xs hover:bg-lb-paper transition-colors"
              >
                <div className="w-8 h-8 rounded-full bg-[#EA4335] flex items-center justify-center">
                  <Mail className="w-4 h-4 text-white" />
                </div>
                <span className="text-sm font-medium text-lb-navy">Gmail</span>
              </a>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(BUSINESS_EMAIL);
                  showToast(t("toast.emailCopied"), "success");
                }}
                className="flex items-center gap-3 px-3 py-2.5 rounded-xs hover:bg-lb-paper transition-colors w-full text-left"
              >
                <div className="w-8 h-8 rounded-full bg-lb-line flex items-center justify-center">
                  <Copy className="w-4 h-4 text-lb-muted" />
                </div>
                <span className="text-sm font-medium text-lb-navy">
                  {t("cards.copyEmail")}
                </span>
              </button>
            </PopoverContent>
          </Popover>

          <div className="bg-lb-paper rounded-xs p-8 text-center">
            <div className="w-14 h-14 rounded-full bg-lb-red flex items-center justify-center mx-auto mb-4">
              <Home className="w-6 h-6 text-white" />
            </div>
            <p className="text-lg font-bold text-lb-navy mb-3">{t("cards.address")}</p>
            <p className="text-sm text-lb-muted leading-relaxed">
              {BUSINESS_ADDRESS}
            </p>
          </div>
        </div>
      </div>

      <SiteFooter />
    </div>
  );
}
