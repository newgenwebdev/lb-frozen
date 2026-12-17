"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { COMPANY } from "@/lib/data/company";
import Button from "@/components/shared/Button";
import { useLoginForm } from "@/lib/forms";
import { useLoginMutation } from "@/lib/queries";

const FEATURES = ["coldChain", "onTime", "both", "certified"] as const;

export default function LoginPage() {
  const tHero = useTranslations("HomeRedesign.hero");
  const t = useTranslations("Auth.login");
  const tNav = useTranslations("Navbar");
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);

  // React Hook Form
  const {
    register,
    handleSubmit,
    formState: { errors, isValid },
  } = useLoginForm();

  // React Query mutation
  const loginMutation = useLoginMutation();

  const onSubmit = async (data: { email: string; password: string }) => {
    try {
      await loginMutation.mutateAsync(data);
      router.push("/");
    } catch (err: any) {
      console.error("Login failed:", err);
    }
  };

  return (
    <div className="flex min-h-screen">
      {/* Left side - Login Form */}
      <div className="flex w-full lg:w-1/2 items-center justify-center px-8 py-12 bg-lb-paper">
        <div className="w-full max-w-md">
          {/* Logo */}
          <Link href="/" className="mb-16 flex justify-center">
            <Image
              src="/lb-logo.png"
              alt={tNav("logoAlt")}
              width={120}
              height={120}
              priority
            />
          </Link>

          {/* Welcome Text */}
          <div className="mb-10 text-center">
            <h1 className="text-3xl font-black text-lb-navy mb-3">
              {t("title")}
            </h1>
            <p className="text-lb-muted">
              {t("subtitle")}
            </p>
          </div>

          {/* Login Form */}
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            {/* Error Message */}
            {loginMutation.error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
                {(loginMutation.error as Error).message || t("invalidCredentials")}
              </div>
            )}

            {/* Email Field */}
            <div>
              <label
                htmlFor="email"
                className="block text-base font-normal text-lb-navy mb-2"
              >
                {t("emailLabel")}
              </label>
              <input
                type="email"
                id="email"
                {...register("email")}
                placeholder={t("emailPlaceholder")}
                className={`w-full px-4 py-3.5 border ${
                  errors.email ? "border-red-500" : "border-lb-line"
                } focus:ring-2 focus:ring-lb-cold focus:border-transparent outline-none transition bg-white text-lb-navy placeholder:text-lb-steel`}
              />
              {errors.email && (
                <p className="mt-1 text-sm text-red-500">{errors.email.message}</p>
              )}
            </div>

            {/* Password Field */}
            <div>
              <label
                htmlFor="password"
                className="block text-base font-normal text-lb-navy mb-2"
              >
                {t("passwordLabel")}
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  id="password"
                  {...register("password")}
                  placeholder={t("passwordPlaceholder")}
                  className={`w-full px-4 py-3.5 border ${
                    errors.password ? "border-red-500" : "border-lb-line"
                  } focus:ring-2 focus:ring-lb-cold focus:border-transparent outline-none transition pr-12 bg-white text-lb-navy placeholder:text-lb-steel`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-lb-steel hover:text-lb-muted"
                >
                  {showPassword ? (
                    <svg
                      className="w-5 h-5"
                      fill="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                      />
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                      />
                    </svg>
                  ) : (
                    <svg
                      className="w-5 h-5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21"
                      />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            {/* Remember Me & Forgot Password */}
            <div className="flex items-center justify-between">
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-5 h-5 text-lb-panel border-lb-line rounded focus:ring-lb-cold cursor-pointer"
                />
                <span className="ml-2 text-sm text-lb-muted">{t("rememberMe")}</span>
              </label>
              <a
                href="/reset-password"
                className="text-sm text-lb-cold hover:text-lb-cold"
              >
                {t("forgotPassword")}
              </a>
            </div>

            {/* Login Button */}
            <Button type="submit" disabled={!isValid || loginMutation.isPending}>
              {loginMutation.isPending ? t("loggingIn") : t("submit")}
            </Button>
          </form>
        </div>
      </div>

      {/* Right side - brand panel in the homepage hero style */}
      <div className="hidden lg:flex lg:w-1/2 bg-lb-panel text-white items-center">
        <div className="w-full max-w-xl mx-auto px-12 py-16">
          <p className="text-sm text-lb-sky tracking-wide mb-6">
            <span className="px-2 py-0.5 rounded-xs bg-lb-red font-bold text-white">{tHero("wholesale")}</span>{" "}
            {tHero("wholesaleText")}
            <span className="mx-2">·</span>
            <span className="px-2 py-0.5 rounded-xs bg-lb-red font-bold text-white">{tHero("retail")}</span>{" "}
            {tHero("retailText")}
          </p>
          <h2 className="text-4xl xl:text-5xl font-black leading-[1.15] tracking-tight">
            {tHero("titleLine1")}
            <br />
            {tHero("titleLine2")}
          </h2>
          <p className="mt-4 font-bold tracking-wide uppercase text-lb-sky">{COMPANY.registeredName}</p>
          <ul className="mt-10 grid grid-cols-2 border-t border-l border-lb-panel-line">
            {FEATURES.map((key) => (
              <li key={key} className="border-r border-b border-lb-panel-line p-5">
                <p className="font-bold">{tHero(`features.${key}.title`)}</p>
                <p className="mt-1.5 text-sm leading-relaxed text-lb-sky">
                  {tHero(`features.${key}.description`)}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
