import { notoSansSC } from "@/lib/fonts";
import HomeHeader from "./HomeHeader";
import HeroSection from "./HeroSection";
import ProductRangeSection from "./ProductRangeSection";
import FlashDealsSection from "./FlashDealsSection";
import ProcessSection from "./ProcessSection";
import DeliveryCheckSection from "./DeliveryCheckSection";
import AboutSection from "./AboutSection";
import OrderingSection from "./OrderingSection";
import ContactSection from "./ContactSection";
import CartButton from "./CartButton";

// Redesigned homepage (see REDESIGN_HOMEPAGE_PLAN.md; colours/layout follow the 网站 guideline)
export default function RedesignHomePage() {
  return (
    <div
      className={`${notoSansSC.variable} font-home min-h-screen bg-lb-cream text-lb-navy`}
    >
      <HomeHeader />
      <main>
        <HeroSection />
        <ProductRangeSection />
        <FlashDealsSection />
        <ProcessSection />
        <DeliveryCheckSection />
        <AboutSection />
        <OrderingSection />
        <ContactSection />
      </main>
      <CartButton />
    </div>
  );
}
