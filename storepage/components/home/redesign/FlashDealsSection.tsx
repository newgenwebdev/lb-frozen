"use client";

// "本周特价" (this week's offers) card. Shows the first three flash-sale products and counts down
// to the next Monday 00:00, when the offers are refreshed.
import Link from "next/link";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { AddToCartSuccessDialog } from "@/components/shared/AddToCartSuccessDialog";
import { getDisplayPrice } from "@/lib/pricing";
import { useProductsQuery } from "@/lib/queries";
import { useCartContext } from "@/lib/CartContext";
import { useUIStore } from "@/lib/stores";
import PhotoFrame from "./PhotoFrame";
import { CONTAINER, SECTION_IDS } from "./layout";

const OFFER_COUNT = 3;

// Milliseconds until the coming Monday 00:00 (local time)
function msUntilNextMonday(now: Date) {
  const next = new Date(now);
  const daysAhead = (8 - now.getDay()) % 7 || 7; // getDay(): 0 = Sunday, 1 = Monday
  next.setDate(now.getDate() + daysAhead);
  next.setHours(0, 0, 0, 0);
  return next.getTime() - now.getTime();
}

function splitDuration(ms: number) {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const pad = (n: number) => String(n).padStart(2, "0");
  return {
    days: Math.floor(totalSeconds / 86400),
    time: `${pad(Math.floor((totalSeconds % 86400) / 3600))}:${pad(
      Math.floor((totalSeconds % 3600) / 60)
    )}:${pad(totalSeconds % 60)}`,
  };
}

// Medusa names a product's only variant "Default variant"; that is not a useful unit
function unitLabel(variantTitle?: string | null) {
  if (!variantTitle || /default/i.test(variantTitle)) return null;
  return variantTitle;
}

const formatRM = (cents: number) => `RM ${(cents / 100).toFixed(2)}`;

export default function FlashDealsSection() {
  const t = useTranslations("HomeRedesign.specials");
  const tp = useTranslations("HomeRedesign.products");
  const { addItem } = useCartContext();
  const { cartSuccessDialog, showCartSuccess, hideCartSuccess } = useUIStore();

  const { data, isLoading } = useProductsQuery({ flash_sale: true, limit: OFFER_COUNT });
  const offers = (data?.products || []).slice(0, OFFER_COUNT);

  // Starts empty so server and client render the same markup, then ticks every second
  const [remaining, setRemaining] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setRemaining(msUntilNextMonday(new Date()));
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, []);
  const countdown = remaining === null ? null : splitDuration(remaining);

  const handleAddToCart = async (
    variantId: string,
    product: { title: string; thumbnail?: string; price: number; variantTitle?: string }
  ) => {
    try {
      await addItem(variantId, 1);
      showCartSuccess({
        name: product.title,
        price: product.price,
        image: product.thumbnail,
        quantity: 1,
        variantTitle: product.variantTitle,
      });
    } catch (error) {
      console.error("Failed to add to cart:", error);
    }
  };

  return (
    <section id={SECTION_IDS.flashSale} className="scroll-mt-20 bg-lb-paper pb-16 lg:pb-24">
      <div className={CONTAINER}>
        <div className="rounded-xs border border-l-4 border-lb-red bg-white px-5 py-6 sm:px-7">
          {/* Title + countdown */}
          <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="text-lg lg:text-xl font-bold text-lb-navy">{t("title")}</h2>
              <p className="mt-1.5 text-[13px] text-lb-steel">{t("subtitle")}</p>
            </div>
            <div className="text-right">
              <span className="block text-xs text-lb-steel">{t("countdownLabel")}</span>
              <span
                className="block text-2xl font-extrabold tabular-nums tracking-tight text-lb-red"
                aria-live="off"
              >
                {countdown ? t("countdown", countdown) : "--"}
              </span>
            </div>
          </div>

          {/* Offers */}
          <div className="grid grid-cols-1 gap-x-7 gap-y-5 md:grid-cols-3">
            {isLoading ? (
              [...Array(OFFER_COUNT)].map((_, i) => (
                <div key={i} className="animate-pulse border-t border-lb-line pt-3 flex gap-3.5">
                  <div className="w-18 h-18 shrink-0 bg-lb-line/60 rounded-[3px]" />
                  <div className="flex-1 space-y-2 pt-3">
                    <div className="h-4 bg-lb-line/60 rounded" />
                    <div className="h-4 w-1/2 bg-lb-line/60 rounded" />
                  </div>
                </div>
              ))
            ) : offers.length > 0 ? (
              offers.map((product) => {
                const variant = product.variants?.[0];
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                const dp = getDisplayPrice(variant as any, product.metadata);
                const price = dp.price || dp.originalPrice || 0;
                const unit = unitLabel(variant?.title);

                return (
                  <div key={product.id} className="flex flex-col border-t border-lb-line pt-3">
                    <Link
                      href={`/product/${product.id}`}
                      className="grid grid-cols-[72px_minmax(0,1fr)] gap-x-3.5 items-center group"
                    >
                      <PhotoFrame
                        src={product.thumbnail}
                        alt={product.title || ""}
                        placeholder={tp("photoPlaceholder")}
                        className="w-18 h-18"
                      />
                      <span>
                        <b className="block text-[15px] font-bold text-lb-navy line-clamp-2 group-hover:underline">
                          {product.title}
                        </b>
                        <span className="text-[13.5px] text-lb-muted">
                          {dp.discountPercent > 0 && dp.originalPrice ? (
                            <s className="mr-1.5 text-lb-steel">{formatRM(dp.originalPrice)}</s>
                          ) : null}
                          <span className="font-bold text-lb-red">{formatRM(price)}</span>
                          {unit && <> ／{unit}</>}
                        </span>
                      </span>
                    </Link>

                    <button
                      type="button"
                      disabled={!variant?.id}
                      onClick={() => {
                        if (!variant?.id) return;
                        handleAddToCart(variant.id, {
                          title: product.title || "",
                          thumbnail: product.thumbnail || undefined,
                          price,
                          variantTitle: variant.title || undefined,
                        });
                      }}
                      className="mt-4 w-full px-3.5 py-2 rounded-xs border border-lb-cold text-[13px] text-lb-cold hover:bg-lb-cold hover:text-white transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {t("addToCart")}
                    </button>
                  </div>
                );
              })
            ) : (
              <div className="md:col-span-3 border-t border-lb-line pt-5 text-sm text-lb-muted">
                {t("empty")}{" "}
                <Link href="/products" className="text-lb-cold underline hover:no-underline">
                  {t("browseAll")}
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>

      <AddToCartSuccessDialog
        open={cartSuccessDialog.open}
        onOpenChange={(open) => !open && hideCartSuccess()}
        product={cartSuccessDialog.product}
      />
    </section>
  );
}
