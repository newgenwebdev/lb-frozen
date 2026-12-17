"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Heart, Trash2, ShoppingCart, ArrowLeft } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import ProtectedNavbar from "@/components/layout/ProtectedNavbar";
import SiteFooter from "@/components/shared/SiteFooter";
import { useWishlist, WishlistItem } from "@/lib/WishlistContext";
import { useCartContext } from "@/lib/CartContext";
import { useAuthContext } from "@/lib/AuthContext";
import { useRouter } from "next/navigation";

export default function WishlistPage() {
  const t = useTranslations("WishlistPage");
  const router = useRouter();
  const { customer } = useAuthContext();
  const { items, loading, removeFromWishlist, clearWishlist } = useWishlist();
  const { addItem } = useCartContext();
  const [addingToCart, setAddingToCart] = useState<string | null>(null);
  const [clearAllDialogOpen, setClearAllDialogOpen] = useState(false);
  const [clearing, setClearing] = useState(false);

  const handleAddToCart = async (item: WishlistItem) => {
    // Check if variant_id exists
    if (!item.variant_id) {
      console.error("Cannot add to cart: no variant_id", item);
      // Remove invalid item from wishlist
      removeFromWishlist(item.product_id);
      return;
    }
    
    try {
      setAddingToCart(item.product_id);
      await addItem(item.variant_id, 1);
      // Optionally remove from wishlist after adding to cart
      // removeFromWishlist(item.product_id);
    } catch (error) {
      console.error("Failed to add to cart:", error);
    } finally {
      setAddingToCart(null);
    }
  };

  const handleRemove = (productId: string) => {
    removeFromWishlist(productId);
  };

  const handleClearAll = async () => {
    setClearing(true);
    try {
      await clearWishlist();
      setClearAllDialogOpen(false);
    } catch (error) {
      console.error("Failed to clear wishlist:", error);
    } finally {
      setClearing(false);
    }
  };

  // Show empty state when no items and not loading
  if (items.length === 0 && !loading) {
    return (
      <div className="min-h-screen bg-white">
        <ProtectedNavbar />
        <div className=" mx-auto px-4 py-16 text-center">
          <Heart className="w-16 h-16 text-lb-steel mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-lb-navy mb-2">
            {t("emptyTitle")}
          </h1>
          <p className="text-lb-muted mb-6">
            {t("emptySubtitle")}
          </p>
          <Link
            href="/products"
            className="inline-flex items-center gap-2 bg-lb-panel text-white px-6 py-3 rounded-xs font-semibold hover:bg-lb-navy-deep transition-colors"
          >
            {t("browseProducts")}
          </Link>
        </div>
        <SiteFooter />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      <ProtectedNavbar />

      <div className="mx-auto px-4 py-8">
        {/* Back button and title */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <button
              onClick={() => router.back()}
              className="w-10 h-10 bg-white rounded-full flex items-center justify-center shadow-sm hover:bg-lb-paper transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-2xl lg:text-3xl font-bold text-lb-navy">
                {t("title")}
              </h1>
              <p className="text-lb-muted">
                {t("itemCount", { count: items.length })}
              </p>
            </div>
          </div>

          {items.length > 0 && (
            <button
              onClick={() => setClearAllDialogOpen(true)}
              className="text-red-600 hover:text-red-700 text-sm font-medium flex items-center gap-1"
            >
              <Trash2 className="w-4 h-4" />
              {t("clearAll")}
            </button>
          )}
        </div>

        {loading ? (
          // Loading skeleton
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {[...Array(4)].map((_, i) => (
              <div
                key={i}
                className="bg-white rounded-xs overflow-hidden shadow-sm animate-pulse"
              >
                <div className="aspect-square bg-lb-line"></div>
                <div className="p-4">
                  <div className="h-5 bg-lb-line rounded mb-2 w-3/4"></div>
                  <div className="h-4 bg-lb-line rounded mb-3 w-1/2"></div>
                  <div className="h-10 bg-lb-line rounded"></div>
                </div>
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          // Empty state
          <div className="text-center py-16">
            <div className="w-24 h-24 bg-lb-paper rounded-full flex items-center justify-center mx-auto mb-6">
              <Heart className="w-12 h-12 text-lb-steel" />
            </div>
            <h2 className="text-xl font-semibold text-lb-navy mb-2">
              {t("emptyTitle")}
            </h2>
            <p className="text-lb-muted mb-6 max-w-md mx-auto">
              {t("emptySubtitleHint")}
            </p>
            <Link
              href="/products"
              className="inline-flex items-center gap-2 bg-lb-panel text-white px-6 py-3 rounded-xs font-semibold hover:bg-lb-navy-deep transition-colors"
            >
              {t("browseProducts")}
            </Link>
          </div>
        ) : (
          // Wishlist items grid
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {items.map((item) => {
              const discount =
                item.original_price && item.original_price > item.price
                  ? Math.round(
                      ((item.original_price - item.price) /
                        item.original_price) *
                        100
                    )
                  : 0;

              return (
                <div
                  key={item.id}
                  className="bg-white rounded-xs overflow-hidden shadow-sm hover:shadow-lg transition-shadow group"
                >
                  {/* Product Image */}
                  <Link
                    href={`/product/${item.handle}`}
                    className="block relative"
                  >
                    <div className="relative aspect-square bg-lb-paper">
                      {discount > 0 && (
                        <div className="absolute top-3 left-3 bg-lb-red text-white text-xs font-semibold px-3 py-1 rounded-xs z-10">
                          {t("percentOff", { discount })}
                        </div>
                      )}

                      {/* Remove button */}
                      <button
                        onClick={(e) => {
                          e.preventDefault();
                          handleRemove(item.product_id);
                        }}
                        className="absolute top-3 right-3 w-8 h-8 bg-white rounded-full flex items-center justify-center shadow-sm hover:bg-red-50 z-10 opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <Trash2 className="w-4 h-4 text-red-500" />
                      </button>

                      {/* Filled heart to show it's in wishlist */}
                      <div className="absolute bottom-3 right-3 w-8 h-8 bg-white rounded-full flex items-center justify-center shadow-sm z-10">
                        <Heart className="w-5 h-5 text-red-500 fill-current" />
                      </div>

                      {item.thumbnail ? (
                        <Image
                          src={item.thumbnail}
                          alt={item.title}
                          fill
                          className="object-contain p-4"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-lb-steel">
                          {t("noImage")}
                        </div>
                      )}
                    </div>
                  </Link>

                  {/* Product Info */}
                  <div className="p-4">
                    <Link href={`/product/${item.handle}`}>
                      <h3 className="font-semibold text-lb-navy mb-1 line-clamp-2 hover:text-lb-panel transition-colors">
                        {item.title}
                      </h3>
                    </Link>

                    {item.variant_title && item.variant_title !== "Default" && (
                      <p className="text-sm text-lb-muted mb-2">
                        {item.variant_title}
                      </p>
                    )}

                    <div className="flex items-baseline gap-2 mb-4">
                      <span className="text-xl font-bold text-lb-navy">
                        RM{(item.price / 100).toFixed(2)}
                      </span>
                      {item.original_price &&
                        item.original_price > item.price && (
                          <span className="text-sm text-lb-steel line-through">
                            RM{(item.original_price / 100).toFixed(2)}
                          </span>
                        )}
                    </div>

                    {/* Add to Cart button */}
                    <button
                      onClick={() => handleAddToCart(item)}
                      disabled={addingToCart === item.product_id}
                      className="w-full flex items-center justify-center gap-2 text-white py-2.5 rounded-xs font-medium hover:bg-lb-navy-deep transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      style={{
                        background:
                          "#E8453C",
                      }}
                    >
                      {addingToCart === item.product_id ? (
                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      ) : (
                        <>
                          <ShoppingCart className="w-4 h-4" />
                          {t("addToCart")}
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Continue Shopping */}
        {items.length > 0 && (
          <div className="mt-12 text-center">
            <Link
              href="/products"
              className="inline-flex items-center gap-2 text-lb-panel font-medium hover:underline"
            >
              <ArrowLeft className="w-4 h-4" />
              {t("continueShopping")}
            </Link>
          </div>
        )}
      </div>

      <SiteFooter />

      {/* Clear All Confirmation Dialog */}
      <Dialog open={clearAllDialogOpen} onOpenChange={setClearAllDialogOpen}>
        <DialogContent className="sm:max-w-md p-0 rounded-xs overflow-hidden">
          <DialogTitle className="sr-only">{t("clearDialog.srTitle")}</DialogTitle>
          <button
            onClick={() => setClearAllDialogOpen(false)}
            className="absolute right-4 top-4 text-lb-steel hover:text-lb-muted z-10"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>

          <div className="p-6 text-center">
            {/* Warning Icon */}
            <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Heart className="w-10 h-10 text-red-500" />
            </div>

            <h2 className="text-xl font-bold text-lb-navy mb-2">{t("clearDialog.title")}</h2>
            <p className="text-lb-muted mb-6">
              {t("clearDialog.description", { count: items.length })}
            </p>

            <div className="space-y-3">
              <button
                onClick={handleClearAll}
                disabled={clearing}
                className="w-full py-3.5 rounded-xs font-medium text-white bg-red-600 hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {clearing ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    {t("clearDialog.clearing")}
                  </>
                ) : (
                  t("clearDialog.confirm")
                )}
              </button>
              <button
                onClick={() => setClearAllDialogOpen(false)}
                disabled={clearing}
                className="w-full py-3.5 rounded-xs font-medium text-lb-muted border border-lb-line hover:bg-lb-paper transition-colors disabled:opacity-50"
              >
                {t("clearDialog.cancel")}
              </button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
