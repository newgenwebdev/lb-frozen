"use client";

import { useState, useEffect, useMemo } from "react";
import Image from "next/image";
import { useParams, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AddToCartSuccessDialog } from "@/components/shared/AddToCartSuccessDialog";
import { ProductReviews } from "@/components/shared/ProductReviews";
import { ProductImageGallery } from "@/components/shared/ProductImageGallery";
import { ShareDialog } from "@/components/shared/ShareDialog";
import { useAuthContext } from "@/lib/AuthContext";
import { useWishlist } from "@/lib/WishlistContext";
import { useToast } from "@/components/ui/toast";
import { useUIStore } from "@/lib/stores";
import { useProductQuery, useAddToCartMutation } from "@/lib/queries";
import type { ProductVariant } from "@/lib/api/types";
import { getDisplayPrice } from "@/lib/pricing";

// Type for variant option display
type VariantOption = {
  id: string;
  title: string;
  price: number;
  label: string;
  stock: number;
};

// Helper function to format price from cents to RM
function formatPrice(amountInCents: number): string {
  return (amountInCents / 100).toFixed(2);
}

// Helper to get total stock across all variants
function getTotalStock(variants: ProductVariant[]): number {
  return variants.reduce((total, v) => total + (v.inventory_quantity || 0), 0);
}

// Loading skeleton component
function ProductSkeleton() {
  return (
    <div className="max-w-7xl mx-auto px-4 lg:px-6 py-4 lg:py-8 animate-pulse">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-12">
        <div className="space-y-4">
          <div className="bg-lb-line rounded-xs lg:rounded-xs aspect-square"></div>
          <div className="bg-lb-line rounded-xs lg:rounded-xs h-64"></div>
        </div>
        <div className="space-y-4 lg:space-y-6">
          <div className="h-6 bg-lb-line rounded w-32"></div>
          <div className="h-10 bg-lb-line rounded w-3/4"></div>
          <div className="h-8 bg-lb-line rounded w-1/2"></div>
          <div className="h-6 bg-lb-line rounded w-1/3"></div>
          <div className="h-12 bg-lb-line rounded"></div>
          <div className="h-14 bg-lb-line rounded"></div>
          <div className="h-14 bg-lb-line rounded"></div>
        </div>
      </div>
    </div>
  );
}

export default function ProductDetailPage() {
  const t = useTranslations("ProductDetail");
  const params = useParams();
  const router = useRouter();
  const productId = params.id as string;
  const { customer, isAuthenticated } = useAuthContext();
  const { isInWishlist, addToWishlist, removeFromWishlist } = useWishlist();
  const { showToast } = useToast();

  // Use React Query for product data fetching
  const { 
    data: product, 
    isLoading: loading, 
    error: queryError 
  } = useProductQuery(productId);
  const error = queryError ? t("failedToLoad") : null;

  // Local UI state (kept as useState - these are component-local)
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState("about");
  const [shareDialogOpen, setShareDialogOpen] = useState(false);
  
  // Zustand UI store for cart success dialog
  const { cartSuccessDialog, showCartSuccess, hideCartSuccess } = useUIStore();
  
  // React Query mutation for add to cart
  const addToCartMutation = useAddToCartMutation();
  const addingToCart = addToCartMutation.isPending;

  // Set default selected variant when product loads
  useEffect(() => {
    if (product?.variants?.length && !selectedVariantId) {
      setSelectedVariantId(product.variants[0].id);
    }
  }, [product, selectedVariantId]);

  // Get selected variant
  const selectedVariant = useMemo((): ProductVariant | null => {
    if (!product || !selectedVariantId) return null;
    return (
      product.variants.find(
        (v: ProductVariant) => v.id === selectedVariantId
      ) || product.variants[0]
    );
  }, [product, selectedVariantId]);

  // Extract metadata with defaults
  const metadata = useMemo(() => {
    const m = product?.metadata || {};
    const variantMeta = selectedVariant?.metadata || {};
    const reviewStats = (product as any)?.review_stats;
    // Use calculated sold_count from completed orders (not from metadata)
    const soldCount = (product as any)?.sold_count || 0;
    const recentSoldCount = (product as any)?.recent_sold_count || 0;
    const priorWeekSoldCount =
      (product as any)?.prior_week_sold_count || 0;

    // A product is "trending" only if it has recent sales AND is selling
    // faster than the prior week (or has no prior data, i.e. just started selling).
    // Stagnant or declining sales should not surface a "Trending" card.
    const isTrending =
      recentSoldCount > 0 &&
      (priorWeekSoldCount === 0 || recentSoldCount > priorWeekSoldCount);
    const trendingGrowthPercent =
      isTrending && priorWeekSoldCount > 0
        ? Math.round(
            ((recentSoldCount - priorWeekSoldCount) / priorWeekSoldCount) * 100
          )
        : null;

    // Format sold count for display (e.g., 150 -> "100+", 1500 -> "1.5K+")
    const formatCount = (count: number): string => {
      if (count >= 1000) {
        return `${(Math.floor(count / 100) / 10).toFixed(1).replace(/\.0$/, '')}K+`;
      }
      if (count >= 100) {
        return `${Math.floor(count / 100) * 100}+`;
      }
      if (count >= 10) {
        return `${Math.floor(count / 10) * 10}+`;
      }
      return count > 0 ? `${count}` : "0";
    };

    return {
      // Use real review stats from review module
      rating: reviewStats?.average_rating || 0,
      reviewsCount: reviewStats?.total_reviews || 0,
      // Use sold count from completed orders
      soldCount: soldCount,
      onSale: Boolean(m.on_sale),
      dealsRank: m.deals_rank ? Number(m.deals_rank) : null,
      discount: Number(variantMeta.discount) || Number(m.discount) || 0,
      freeShipping: m.free_shipping !== false, // default true
      shippingDays: String(m.shipping_days || "3-7"),
      shippingMethod: String(m.shipping_method || "Standard"),
      // Use soldCount for popular choice (from completed orders); null hides the card
      popularChoiceCount: soldCount > 0 ? formatCount(soldCount) : null,
      popularChoiceDescription: String(
        m.popular_choice_description || t("popularChoiceDefault")
      ),
      // Trending = product is gaining momentum (week-over-week growth or new
      // sales with no prior data). null hides the card entirely.
      trendingCount: isTrending ? String(recentSoldCount) : null,
      trendingGrowthPercent,
      shippingConfirmation: String(
        m.shipping_confirmation_text ||
          "Ships within 24 hours after payment confirmation."
      ),
    };
  }, [product, selectedVariant, t]);

  // Build variant options for display
  const variantOptions = useMemo((): VariantOption[] => {
    if (!product || !product.variants || product.variants.length <= 1)
      return [];

    // Check if it's a default variant (single variant with title "Default")
    if (
      product.variants.length === 1 &&
      product.variants[0].title === "Default"
    ) {
      return [];
    }

    return product.variants.map((variant: ProductVariant): VariantOption => {
      const price = getDisplayPrice(variant, product.metadata).price;
      return {
        id: variant.id,
        title: variant.title,
        price,
        label: `${variant.title} (RM${formatPrice(price)})`,
        stock: variant.inventory_quantity || 0,
      };
    });
  }, [product]);

  // Get option type name (e.g., "Weight", "Size", etc.)
  const optionTypeName = useMemo(() => {
    if (!product?.options || product.options.length === 0) return t("optionFallback");
    // Filter out "Default" option
    const nonDefaultOption = product.options.find(
      (o: { title: string }) => o.title !== "Default"
    );
    return nonDefaultOption?.title || t("optionFallback");
  }, [product, t]);

  // Current price and original price
  // Flat discount derived from default/retail price, applied uniformly across
  // roles. e.g. default RM 100, VIP RM 90, supplier RM 80, discount 10% →
  // discount amount = RM 10 → retail pays 90, VIP pays 80, supplier pays 70.
  const displayPrice = getDisplayPrice(selectedVariant, product?.metadata);
  const discountAmount = displayPrice.discountAmount;
  const currentPrice = displayPrice.price;
  const originalPrice = displayPrice.originalPrice;
  const totalStock = product ? getTotalStock(product.variants) : 0;
  const variantStock = selectedVariant?.inventory_quantity || 0;

  const incrementQuantity = () => {
    const maxStock = variantOptions.length > 0 ? variantStock : totalStock;
    if (quantity < maxStock) {
      setQuantity(quantity + 1);
    }
  };

  const decrementQuantity = () => {
    if (quantity > 1) {
      setQuantity(quantity - 1);
    }
  };

  const handleAddToCart = async () => {
    if (!selectedVariant || !product) return;

    try {
      const updatedCart = await addToCartMutation.mutateAsync({
        variantId: selectedVariant.id,
        quantity,
      });

      // Price actually charged by the cart (role / tier / discount applied
      // server-side); fall back to the displayed price.
      const cartLine = updatedCart?.items?.find(
        (i: any) => i.variant_id === selectedVariant.id
      );
      const variantPrice = Number(cartLine?.unit_price) || currentPrice;
      const productImage = product.thumbnail || product.images?.[0]?.url;

      // Show success dialog using Zustand
      showCartSuccess({
        name: product.title,
        price: variantPrice,
        image: productImage,
        quantity: quantity,
        variantTitle: selectedVariant.title,
      });
    } catch (err) {
      console.error("Error adding to cart:", err);
      showToast(t("failedToAddToCart"), "error");
    }
  };

  const handleBuyNow = async () => {
    if (!selectedVariant) return;

    try {
      await addToCartMutation.mutateAsync({
        variantId: selectedVariant.id,
        quantity,
      });
      router.push("/cart");
    } catch (err) {
      console.error("Error adding to cart:", err);
      showToast(t("failedToCheckout"), "error");
    }
  };

  if (loading) {
    return <ProductSkeleton />;
  }

  if (error || !product) {
    return (
      <div className="mx-auto px-4 lg:px-6 py-8 text-center">
        <h1 className="text-2xl font-bold text-lb-navy mb-4">
          {t("notFoundTitle")}
        </h1>
        <p className="text-lb-muted mb-6">
          {error || t("notFoundDescription")}
        </p>
        <Button onClick={() => router.push("/products")}>
          {t("browseProducts")}
        </Button>
      </div>
    );
  }

  const displayStock = variantOptions.length > 0 ? variantStock : totalStock;

  // Wishlist handler
  const handleWishlistClick = () => {
    if (isInWishlist(productId)) {
      removeFromWishlist(productId);
      showToast(t("removedFromWishlist"), "success");
    } else {
      // addToWishlist needs full product info, not just productId
      addToWishlist({
        product_id: productId,
        variant_id: selectedVariant?.id || product.variants?.[0]?.id || "",
        title: product.title,
        handle: product.handle || productId,
        thumbnail: product.thumbnail,
        price: currentPrice,
        original_price: discountAmount > 0 ? originalPrice : undefined,
        currency: "myr",
      });
      showToast(t("addedToWishlist"), "success");
    }
  };

  // Share handler
  const handleShareClick = () => {
    setShareDialogOpen(true);
  };

  return (
    <div className="mx-auto px-4 lg:px-6 py-4 lg:py-8">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-12">
        {/* Left - Image Gallery */}
        <div className="space-y-4">
          <ProductImageGallery
            images={product.images || []}
            thumbnail={product.thumbnail}
            productTitle={product.title}
            discount={displayPrice.discountPercent}
            isInWishlist={isInWishlist(productId)}
            onWishlistClick={handleWishlistClick}
            onShareClick={handleShareClick}
          />

          {/* Tabs Section */}
          <div className="mt-4 lg:mt-6 border border-lb-line rounded-xs lg:rounded-xs">
            <div className="flex justify-evenly border-b border-lb-line">
              <button
                onClick={() => setActiveTab("about")}
                className={`py-3 lg:py-4 px-2 text-sm lg:text-base font-medium border-b-2 transition-colors ${
                  activeTab === "about"
                    ? "border-lb-navy text-lb-navy"
                    : "border-transparent text-lb-muted hover:text-lb-navy"
                }`}
              >
                {t("tabAbout")}
              </button>
              <button
                onClick={() => setActiveTab("reviews")}
                className={`py-4 px-2 font-medium border-b-2 transition-colors ${
                  activeTab === "reviews"
                    ? "border-lb-navy text-lb-navy"
                    : "border-transparent text-lb-muted hover:text-lb-navy"
                }`}
              >
                {t("tabReviews")}
              </button>
            </div>

            <div className="py-4 px-4 lg:py-8 lg:px-8">
              {activeTab === "about" && (
                <div>
                  <h3 className="text-lg lg:text-xl font-semibold mb-3 lg:mb-4">
                    {t("aboutTitle")}
                  </h3>
                  <p className="text-sm lg:text-base text-lb-muted leading-relaxed">
                    {product.description || t("noDescription")}
                  </p>
                </div>
              )}
              {activeTab === "reviews" && (
                <ProductReviews
                  productId={productId}
                  productName={product.title}
                  isAuthenticated={isAuthenticated}
                  customerName={customer ? `${customer.first_name || ''} ${customer.last_name || ''}`.trim() : undefined}
                />
              )}
            </div>
          </div>
        </div>

        {/* Right - Product Info */}
        <div className="space-y-4 lg:space-y-6">
          {/* Delivery Badge */}
          <div className="flex flex-wrap items-center gap-2">
            {metadata.onSale && (
              <Badge
                variant="outline"
                className="bg-lb-red text-white border-0 hover:bg-lb-red text-xs"
              >
                <svg
                  className="w-3 h-3 lg:w-4 lg:h-4 mr-1"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path d="M8 16.5a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zM15 16.5a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0z" />
                  <path d="M3 4a1 1 0 00-1 1v10a1 1 0 001 1h1.05a2.5 2.5 0 014.9 0H10a1 1 0 001-1V5a1 1 0 00-1-1H3zM14 7a1 1 0 00-1 1v6.05A2.5 2.5 0 0115.95 16H17a1 1 0 001-1v-5a1 1 0 00-.293-.707l-2-2A1 1 0 0015 7h-1z" />
                </svg>
                {t("onSale")}
              </Badge>
            )}
            {metadata.dealsRank && (
              <span className="text-xs lg:text-sm text-lb-muted">
                {t("dealsRank", { rank: metadata.dealsRank })}
              </span>
            )}
          </div>

          {/* Product Title */}
          <h1 className="text-xl lg:text-3xl font-bold text-lb-navy">
            {product.title}
          </h1>

          {/* Price */}
          <div className="flex items-center gap-2 lg:gap-3">
            <span className="text-2xl lg:text-3xl font-bold text-lb-navy">
              RM{formatPrice(currentPrice)}
            </span>
            {discountAmount > 0 && (
              <span className="text-base lg:text-lg text-lb-red line-through">
                RM{formatPrice(originalPrice)}
              </span>
            )}
          </div>

          {/* Rating and Sold Count */}
          {(metadata.rating > 0 || metadata.soldCount > 0) && (
            <div className="flex items-center gap-2">
              {metadata.rating > 0 && (
                <>
                  <div className="flex text-yellow-400">
                    {[...Array(5)].map((_, i) => (
                      <svg
                        key={i}
                        className={`w-4 h-4 lg:w-5 lg:h-5 fill-current ${
                          i < Math.floor(metadata.rating)
                            ? "text-yellow-400"
                            : "text-gray-200"
                        }`}
                        viewBox="0 0 20 20"
                      >
                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                      </svg>
                    ))}
                  </div>
                  <span className="text-sm text-lb-muted">
                    {metadata.rating.toFixed(1)} ({t("reviewCount", { count: metadata.reviewsCount })})
                  </span>
                </>
              )}
              {metadata.soldCount > 0 && (
                <span className="text-sm text-lb-muted">
                  {metadata.rating > 0 && ' · '}
                  {t("soldCount", { count: metadata.soldCount.toLocaleString() })}
                </span>
              )}
            </div>
          )}

          {/* Variant Options (Weight, Size, etc.) */}
          {variantOptions.length > 0 && (
            <div className="space-y-2">
              <label className="text-xs lg:text-sm font-semibold text-lb-navy">
                {optionTypeName}
              </label>
              <div className="flex flex-wrap gap-2 lg:gap-3">
                {variantOptions.map((option: VariantOption) => (
                  <button
                    key={option.id}
                    onClick={() => {
                      setSelectedVariantId(option.id);
                      setQuantity(1); // Reset quantity when variant changes
                    }}
                    disabled={option.stock === 0}
                    className={`px-4 lg:px-6 py-2 lg:py-3 rounded-xs border-2 transition-colors text-xs lg:text-sm ${
                      selectedVariantId === option.id
                        ? "border-lb-navy bg-lb-paper"
                        : option.stock === 0
                        ? "border-lb-line bg-lb-paper text-lb-steel cursor-not-allowed"
                        : "border-lb-line hover:border-lb-line"
                    }`}
                  >
                    <span className="font-medium">{option.label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Quantity & Stock */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3 lg:gap-4">
              <button
                onClick={decrementQuantity}
                disabled={quantity <= 1}
                className="w-8 h-8 lg:w-10 lg:h-10 rounded-xs border border-lb-line flex items-center justify-center hover:bg-lb-paper text-base lg:text-lg disabled:opacity-50 disabled:cursor-not-allowed"
              >
                −
              </button>
              <span className="text-base lg:text-lg font-semibold w-10 lg:w-12 text-center">
                {quantity}
              </span>
              <button
                onClick={incrementQuantity}
                disabled={quantity >= displayStock}
                className="w-8 h-8 lg:w-10 lg:h-10 rounded-xs border border-lb-line flex items-center justify-center hover:bg-lb-paper text-base lg:text-lg disabled:opacity-50 disabled:cursor-not-allowed"
              >
                +
              </button>
            </div>
            <span className="text-xs lg:text-sm text-lb-muted">
              {t("itemsInStock", { count: displayStock })}
            </span>
          </div>

          {/* Action Buttons */}
          <div className="space-y-2 lg:space-y-3">
            <Button
              onClick={handleBuyNow}
              disabled={addingToCart || displayStock === 0}
              className={`w-full py-4 lg:py-6 text-base lg:text-lg border-0 text-white disabled:opacity-50 ${
                displayStock === 0 ? "bg-lb-steel" : "bg-lb-red hover:bg-lb-red-dark"
              }`}
            >
              {displayStock === 0
                ? t("outOfStock")
                : addingToCart
                ? t("adding")
                : t("buyNow")}
            </Button>
            <Button
              variant="outline"
              onClick={handleAddToCart}
              disabled={addingToCart || displayStock === 0}
              className="w-full py-4 lg:py-6 text-base lg:text-lg disabled:opacity-50"
            >
              {addingToCart ? t("adding") : t("addToCart")}
            </Button>
          </div>

          {/* Product Insights */}
          {(metadata.popularChoiceCount !== null ||
            metadata.trendingCount !== null) && (
            <div className="grid grid-cols-2 gap-3 lg:gap-4 pt-3 lg:pt-4 border-t">
              {metadata.popularChoiceCount !== null && (
                <div className="flex items-start gap-2 lg:gap-3">
                  <svg
                    className="w-4 h-4 lg:w-5 lg:h-5 text-lb-muted mt-1"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                  </svg>
                  <div>
                    <div className="text-xs lg:text-sm font-semibold text-lb-navy">
                      {t("popularChoice")}
                    </div>
                    <div className="text-xl lg:text-2xl font-bold text-lb-navy">
                      {metadata.popularChoiceCount}
                    </div>
                    <div className="text-[10px] lg:text-xs text-lb-muted">
                      {metadata.popularChoiceDescription}
                    </div>
                  </div>
                </div>
              )}
              {metadata.trendingCount !== null && (
                <div className="flex items-start gap-3">
                  <svg
                    className="w-5 h-5 text-lb-muted mt-1"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path d="M2 11a1 1 0 011-1h2a1 1 0 011 1v5a1 1 0 01-1 1H3a1 1 0 01-1-1v-5zM8 7a1 1 0 011-1h2a1 1 0 011 1v9a1 1 0 01-1 1H9a1 1 0 01-1-1V7zM14 4a1 1 0 011-1h2a1 1 0 011 1v12a1 1 0 01-1 1h-2a1 1 0 01-1-1V4z" />
                  </svg>
                  <div>
                    <div className="text-sm font-semibold text-lb-navy">
                      {t("trending")}
                    </div>
                    <div className="text-2xl font-bold text-lb-navy">
                      {metadata.trendingCount}
                    </div>
                    {metadata.trendingGrowthPercent !== null ? (
                      <div className="text-xs text-emerald-600 font-semibold">
                        {t("trendingGrowth", { percent: metadata.trendingGrowthPercent })}
                      </div>
                    ) : (
                      <div className="text-xs text-lb-muted">
                        {t("soldThisWeek")}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Payment Info */}
          <div className="space-y-3 pt-3 lg:pt-4 border-t">
            <div className="flex items-start gap-2 lg:gap-3">
              <svg
                className="w-4 h-4 lg:w-5 lg:h-5 text-lb-muted mt-0.5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"
                />
              </svg>
              <div className="flex-1">
                <div className="font-semibold text-xs lg:text-sm text-lb-navy mb-2">
                  {t("paymentOptions")}
                </div>
                <div className="flex gap-2">
                  <div className="w-10 h-7 lg:w-12 lg:h-8 bg-white border border-lb-line rounded flex items-center justify-center">
                    <svg
                      className="h-4"
                      viewBox="0 0 48 32"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <rect width="48" height="32" rx="4" fill="#00579F" />
                      <path
                        d="M16 11h-4v10h4V11zM22 11h-4l4 10h4l-4-10z"
                        fill="white"
                      />
                    </svg>
                  </div>
                  <div className="w-12 h-8 bg-white border border-lb-line rounded flex items-center justify-center">
                    <svg
                      className="h-4"
                      viewBox="0 0 48 32"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <rect width="48" height="32" rx="4" fill="#EB001B" />
                      <circle cx="20" cy="16" r="8" fill="#FF5F00" />
                      <circle cx="28" cy="16" r="8" fill="#F79E1B" />
                    </svg>
                  </div>
                  <div className="w-12 h-8 bg-white border border-lb-line rounded flex items-center justify-center">
                    <svg
                      className="h-4"
                      viewBox="0 0 48 32"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <rect width="48" height="32" rx="4" fill="#1434CB" />
                      <path
                        d="M20 11h8v10h-8V11z"
                        fill="white"
                        fillOpacity="0.8"
                      />
                    </svg>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      <AddToCartSuccessDialog
        open={cartSuccessDialog.open}
        onOpenChange={(open) => !open && hideCartSuccess()}
        product={cartSuccessDialog.product}
      />

      <ShareDialog
        open={shareDialogOpen}
        onOpenChange={setShareDialogOpen}
        productTitle={product.title}
        productUrl={typeof window !== 'undefined' ? window.location.href : ''}
      />
    </div>
  );
}
