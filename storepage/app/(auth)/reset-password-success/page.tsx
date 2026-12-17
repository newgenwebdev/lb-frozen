"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import Button from "@/components/shared/Button";
import Navbar from "@/components/layout/Navbar";

export default function ResetPasswordSuccessPage() {
  const t = useTranslations("Auth.resetPasswordSuccess");
  const router = useRouter();

  const handleLogin = () => {
    router.push("/login");
  };

  return (
    <div className="min-h-screen bg-lb-paper">
      <Navbar />

      <div className="flex items-center justify-center px-8 py-20">
        <div className="w-full max-w-md bg-white px-12 py-16 shadow-sm text-center">
          {/* Illustration */}
          <div className="mb-8 flex justify-center">
            <Image
              src="/illustration-1-resetpassword-success.png"
              alt={t("illustrationAlt")}
              width={250}
              height={250}
              priority
            />
          </div>

          {/* Title */}
          <h1 className="text-3xl font-semibold text-lb-navy mb-4">
            {t("title")}
          </h1>

          {/* Description */}
          <p className="text-base text-lb-muted mb-8">
            {t.rich("description", { br: () => <br /> })}
          </p>

          {/* Login Button */}
          <Button onClick={handleLogin}>{t("cta")}</Button>
        </div>
      </div>
    </div>
  );
}
