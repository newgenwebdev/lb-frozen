"use client";

import { useState, useRef, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import Navbar from "@/components/layout/Navbar";
import Button from "@/components/shared/Button";

function OTPContent() {
  const t = useTranslations("Auth.otp");
  const searchParams = useSearchParams();
  const [otp, setOtp] = useState(["", "", "", "", ""]);
  // Get email from URL params or use empty string
  const emailFromParams = searchParams.get("email") || "";
  const [email, setEmail] = useState(emailFromParams);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const handleOtpChange = (index: number, value: string) => {
    if (value.length > 1) return;

    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);

    // Auto focus next input
    if (value && index < 4) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (
    index: number,
    e: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
  };

  const handleResendCode = () => {
  };

  return (
    <div className="min-h-screen bg-lb-paper">
      <Navbar />

      <div className="flex items-center justify-center px-8 py-20">
        <div className="w-full max-w-xl bg-white px-12 py-16 shadow-sm">
          {/* Title */}
          <div className="mb-8 text-center">
            <h1 className="text-3xl font-semibold text-lb-navy mb-4">
              {t("title")}
            </h1>
            <p className="text-base text-lb-muted">
              {t.rich("description", { br: () => <br /> })}
            </p>
          </div>

          {/* Email Display */}
          <div className="mb-10 flex items-center justify-center gap-3 px-6 py-4 bg-white border border-lb-line rounded-xs text-base text-lb-navy">
            <svg
              className="w-6 h-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
              />
            </svg>
            <span>{email}</span>
            <button className="text-lb-steel hover:text-lb-muted">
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
                  d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"
                />
              </svg>
            </button>
          </div>

          {/* OTP Input Form */}
          <form onSubmit={handleLogin} className="space-y-6">
            {/* OTP Boxes */}
            <div className="grid grid-cols-5 gap-3">
              {otp.map((digit, index) => (
                <input
                  key={index}
                  ref={(el) => {
                    inputRefs.current[index] = el;
                  }}
                  type="text"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleOtpChange(index, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(index, e)}
                  className="w-full h-16 text-center text-2xl font-normal border-2 border-lb-line focus:border-lb-cold focus:ring-0 outline-none transition"
                />
              ))}
            </div>

            {/* Login Button */}
            <Button type="submit" disabled={otp.some((digit) => !digit)}>
              {t("submit")}
            </Button>

            {/* Resend Code */}
            <Button
              type="button"
              variant="secondary"
              onClick={handleResendCode}
            >
              {t("resend")}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default function OTPPage() {
  const t = useTranslations("Auth");
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-lb-paper">
        <Navbar />
        <div className="flex items-center justify-center px-8 py-20">
          <div className="text-center">{t("loading")}</div>
        </div>
      </div>
    }>
      <OTPContent />
    </Suspense>
  );
}
