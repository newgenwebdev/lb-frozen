"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { ShoppingCart } from "lucide-react";
import { useCartContext } from "@/lib/CartContext";

// Floating cart button (bottom-right), as in the guideline's cart-fab
export default function CartButton() {
  const t = useTranslations("HomeRedesign.cartButton");
  const { cartCount } = useCartContext();

  return (
    <Link
      href="/cart"
      aria-label={t("label", { count: cartCount })}
      title={t("label", { count: cartCount })}
      className="fixed bottom-5 right-5 lg:bottom-8 lg:right-8 z-40 w-13 h-13 lg:w-14 lg:h-14 rounded-full bg-lb-panel text-white shadow-[0_6px_18px_rgba(9,15,35,0.28)] flex items-center justify-center hover:bg-lb-cold transition-colors"
    >
      <ShoppingCart className="w-5 h-5 lg:w-6 lg:h-6" strokeWidth={1.75} />
      {cartCount > 0 && (
        <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-lb-red text-white text-[10.5px] font-bold flex items-center justify-center border-2 border-lb-paper tabular-nums">
          {cartCount}
        </span>
      )}
    </Link>
  );
}
