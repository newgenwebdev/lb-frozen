"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { applyPWP, checkPWP, type PWPOffer } from "@/lib/api/cart";

const fmt = (cents: number) => `RM${(cents / 100).toFixed(2)}`;

/**
 * Purchase-With-Purchase offers for the current cart.
 * Re-checks eligibility whenever the cart contents/total change.
 */
export function PWPOffers({
  cartKey,
  onApplied,
}: {
  /** Changes whenever the cart contents change (e.g. ids+qty+total). */
  cartKey: string;
  onApplied: () => Promise<void> | void;
}) {
  const t = useTranslations("PWP");
  const [offers, setOffers] = useState<PWPOffer[]>([]);
  const [applying, setApplying] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    checkPWP()
      .then((res) => {
        if (!cancelled) setOffers(res?.eligible_offers || []);
      })
      .catch(() => {
        if (!cancelled) setOffers([]);
      });
    return () => {
      cancelled = true;
    };
  }, [cartKey]);

  if (offers.length === 0) return null;

  const handleAdd = async (offer: PWPOffer) => {
    const variantId = offer.reward_product?.variants?.[0]?.id;
    if (!variantId) return;
    setApplying(offer.rule_id);
    setError(null);
    try {
      await applyPWP(offer.rule_id, variantId);
      await onApplied();
    } catch (e: any) {
      setError(e?.message || t("addFailed"));
    } finally {
      setApplying(null);
    }
  };

  return (
    <div className="bg-white rounded-xs p-6 border border-amber-200">
      <h3 className="font-bold text-lb-navy text-lg mb-1">{t("title")}</h3>
      <p className="text-sm text-lb-muted mb-4">{t("subtitle")}</p>
      <div className="space-y-3">
        {offers.map((offer) => (
          <div key={offer.rule_id} className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="font-medium text-lb-navy truncate">
                {offer.reward_product?.title || offer.name}
              </p>
              <p className="text-sm">
                <span className="text-lb-red font-semibold">{fmt(offer.discounted_price)}</span>{" "}
                <span className="text-lb-steel line-through">{fmt(offer.original_price)}</span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleAdd(offer)}
              disabled={!!applying || offer.is_out_of_stock}
              className="shrink-0 px-4 py-2 rounded-xs text-sm font-semibold text-white disabled:opacity-50"
              style={{ background: "#E8453C" }}
            >
              {offer.is_out_of_stock ? t("outOfStock") : applying === offer.rule_id ? t("adding") : t("add")}
            </button>
          </div>
        ))}
      </div>
      {error && <p className="text-sm text-red-600 mt-3">{error}</p>}
    </div>
  );
}
