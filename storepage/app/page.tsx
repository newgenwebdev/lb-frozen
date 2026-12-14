import LegacyHomePage from "@/components/home/legacy/LegacyHomePage";
import RedesignHomePage from "@/components/home/redesign/RedesignHomePage";
import type { Metadata } from "next";
import { HOME_VARIANT } from "@/lib/config/home";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default function HomePage() {
  return HOME_VARIANT === "legacy" ? <LegacyHomePage /> : <RedesignHomePage />;
}
