"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { ChevronDown, X } from "lucide-react";
import { whatsappUrl } from "@/lib/data/company";
import { useProductRange } from "@/lib/useProductRange";
import { useQuoteListStore } from "@/lib/stores";

type FormField = "name" | "company" | "phone" | "notes";
type FormErrors = Partial<Record<"name" | "phone", string>>;

const inputClass =
  "w-full h-12 px-3.5 rounded-xs bg-lb-navy-deep border border-lb-navy-line text-[#F7FBFF] text-[15px] placeholder:text-[#93B7E0] outline-none focus:border-white transition-colors";

// Quote request form, rendered inside the blue contact section. Nothing is stored:
// submitting opens WhatsApp with the message filled in.
export default function QuoteForm() {
  const t = useTranslations("HomeRedesign.quote");
  const { categories: productRange } = useProductRange();
  const savedCategories = useQuoteListStore((state) => state.categories);
  const addCategory = useQuoteListStore((state) => state.add);
  const removeCategory = useQuoteListStore((state) => state.remove);

  // The quote list store skips automatic hydration; load the saved categories once mounted
  useEffect(() => {
    useQuoteListStore.persist.rehydrate();
  }, []);

  const [form, setForm] = useState<Record<FormField, string>>({
    name: "",
    company: "",
    phone: "",
    notes: "",
  });
  const [errors, setErrors] = useState<FormErrors>({});

  // Category names from the admin; saved picks that no longer exist are ignored
  const rangeNames = productRange.map((category) => category.name);
  const categories = savedCategories.filter((name) => rangeNames.includes(name));
  const availableCategories = rangeNames.filter((name) => !categories.includes(name));

  const handleChange =
    (field: FormField) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      setForm((prev) => ({ ...prev, [field]: e.target.value }));
      if (field === "name" || field === "phone") {
        setErrors((prev) => ({ ...prev, [field]: undefined }));
      }
    };

  const buildMessage = () => {
    const lines = [t("message.greeting"), ""];
    lines.push(t("message.name", { value: form.name.trim() }));
    if (form.company.trim()) lines.push(t("message.company", { value: form.company.trim() }));
    lines.push(t("message.phone", { value: form.phone.trim() }));
    if (categories.length > 0) {
      lines.push(
        t("message.categories", {
          value: categories.join(t("listSeparator")),
        })
      );
    }
    if (form.notes.trim()) lines.push(t("message.notes", { value: form.notes.trim() }));
    return lines.join("\n");
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const nextErrors: FormErrors = {};
    if (!form.name.trim()) nextErrors.name = t("nameRequired");
    if (!form.phone.trim()) nextErrors.phone = t("phoneRequired");
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    // Nothing is stored: the details go straight into a WhatsApp message
    window.open(whatsappUrl(buildMessage()), "_blank", "noopener,noreferrer");
  };

  return (
        <form onSubmit={handleSubmit} noValidate className="grid gap-4 sm:grid-cols-2">
          <Field label={t("name")} htmlFor="quote-name" error={errors.name}>
            <input
              id="quote-name"
              type="text"
              autoComplete="name"
              value={form.name}
              onChange={handleChange("name")}
              placeholder={t("namePlaceholder")}
              aria-invalid={!!errors.name}
              className={inputClass}
            />
          </Field>

          <Field label={t("company")} htmlFor="quote-company">
            <input
              id="quote-company"
              type="text"
              autoComplete="organization"
              value={form.company}
              onChange={handleChange("company")}
              placeholder={t("companyPlaceholder")}
              className={inputClass}
            />
          </Field>

          <Field label={t("phone")} htmlFor="quote-phone" error={errors.phone}>
            <input
              id="quote-phone"
              type="tel"
              autoComplete="tel"
              value={form.phone}
              onChange={handleChange("phone")}
              placeholder={t("phonePlaceholder")}
              aria-invalid={!!errors.phone}
              className={inputClass}
            />
          </Field>

          <Field label={t("categories")} htmlFor="quote-category">
            <div className="relative">
              <select
                id="quote-category"
                value=""
                onChange={(e) => {
                  if (e.target.value) addCategory(e.target.value);
                }}
                disabled={availableCategories.length === 0}
                className={`${inputClass} appearance-none cursor-pointer pr-12 disabled:cursor-not-allowed disabled:opacity-60`}
              >
                <option value="">{t("addCategory")}</option>
                {availableCategories.map((name) => (
                  <option key={name} value={name} className="text-lb-navy">
                    {name}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-lb-sky"
                aria-hidden
              />
            </div>

            {/* Selected categories (kept in the persisted quote-list store) */}
            <div className="mt-2.5 flex flex-wrap gap-2 min-h-8">
              {categories.length === 0 ? (
                <span className="text-[13px] text-[#93B7E0] self-center">{t("noCategories")}</span>
              ) : (
                categories.map((name) => (
                  <span
                    key={name}
                    className="inline-flex items-center gap-1.5 h-8 pl-3 pr-1.5 rounded-xs border border-lb-navy-line bg-lb-navy-deep text-[13px] text-[#F7FBFF]"
                  >
                    {name}
                    <button
                      type="button"
                      onClick={() => removeCategory(name)}
                      aria-label={t("removeCategory", { name })}
                      className="w-6 h-6 flex items-center justify-center text-white/60 hover:text-white cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </span>
                ))
              )}
            </div>
          </Field>

          <Field label={t("notes")} htmlFor="quote-notes" className="sm:col-span-2">
            <textarea
              id="quote-notes"
              rows={4}
              value={form.notes}
              onChange={handleChange("notes")}
              placeholder={t("notesPlaceholder")}
              className={`${inputClass} h-auto py-3 resize-y`}
            />
          </Field>

          <div className="sm:col-span-2">
            <button
              type="submit"
              className="h-12 px-6 rounded-xs bg-lb-red hover:bg-lb-red-dark text-white text-[15px] font-medium transition-colors cursor-pointer"
            >
              {t("submit")}
            </button>
            <p className="mt-3.5 text-[12.5px] text-lb-sky">{t("privacy")}</p>
          </div>
        </form>
  );
}

function Field({
  label,
  htmlFor,
  error,
  className = "",
  children,
}: {
  label: string;
  htmlFor: string;
  error?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="block mb-1.5 text-[13px] text-lb-sky">
        {label}
      </label>
      {children}
      {error && <p className="mt-1.5 text-[13px] text-[#FFC2BA]">{error}</p>}
    </div>
  );
}
