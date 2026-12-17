"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useCartContext } from "@/lib/CartContext";
import { useAuthContext } from "@/lib/AuthContext";
import { useToast } from "@/components/ui/toast";
import { PWPOffers } from "@/components/shared/PWPOffers";

// Type for item to remove
interface RemoveItemData {
  id: string;
  title: string;
  price: number;
  image?: string;
}

export default function CartPage() {
  const t = useTranslations("Cart");
  const tSummary = useTranslations("OrderSummary");
  const router = useRouter();
  const { cart, loading, updateItem, removeItem, refreshCart } = useCartContext();
  const { customer, isAuthenticated } = useAuthContext();
  const { showToast } = useToast();
  const [isShippingOpen, setIsShippingOpen] = useState(false);
  const [removeDialogOpen, setRemoveDialogOpen] = useState(false);
  const [itemToRemove, setItemToRemove] = useState<RemoveItemData | null>(null);
  const [clearAllDialogOpen, setClearAllDialogOpen] = useState(false);
  const [clearingAll, setClearingAll] = useState(false);
  
  // Promo code state
  const [promoCode, setPromoCode] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<any>(null);
  const [promoError, setPromoError] = useState<string | null>(null);
  const [applyingPromo, setApplyingPromo] = useState(false);

  // Load applied promo from cart metadata on cart load
  useEffect(() => {
    if (cart?.metadata?.applied_membership_promo_id) {
      setAppliedPromo({
        code: cart.metadata.applied_membership_promo_name || t("memberPromoFallback"),
        type: cart.metadata.applied_membership_promo_type || 'percentage',
        value: cart.metadata.applied_membership_promo_value || 0,
        discount: cart.metadata.applied_membership_promo_discount || 0,
      });
    } else {
      setAppliedPromo(null);
    }
  }, [cart?.metadata?.applied_membership_promo_id]);

  const handleQuantityChange = async (itemId: string, newQuantity: number) => {
    if (newQuantity < 1) return;
    try {
      await updateItem(itemId, newQuantity);
    } catch (error) {
      console.error("Failed to update quantity:", error);
      showToast(t("toast.updateQuantityFailed"), "error");
    }
  };

  const handleRemoveItem = async (itemId: string) => {
    try {
      await removeItem(itemId);
      setRemoveDialogOpen(false);
      setItemToRemove(null);
    } catch (error) {
      console.error("Failed to remove item:", error);
      showToast(t("toast.removeItemFailed"), "error");
    }
  };

  const openRemoveDialog = (item: RemoveItemData) => {
    setItemToRemove(item);
    setRemoveDialogOpen(true);
  };

  const handleClearAll = async () => {
    setClearingAll(true);
    try {
      // Remove items one by one
      for (const item of cartItems) {
        await removeItem(item.id);
      }
      setClearAllDialogOpen(false);
      showToast(t("toast.clearSuccess"), "success");
    } catch (error) {
      console.error("Failed to clear cart:", error);
      showToast(t("toast.clearFailed"), "error");
    } finally {
      setClearingAll(false);
    }
  };

  const applyPromo = async () => {
    if (!cart?.id) {
      setPromoError(t("promo.cartNotFound"));
      return;
    }
    
    setApplyingPromo(true);
    setPromoError(null);
    
    try {
      // Call Medusa backend directly with credentials
      const backendUrl = process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL || 'http://localhost:9000';
      const publishableKey = process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_API_KEY;
      
      // Get auth token from localStorage
      const authToken = typeof window !== 'undefined' 
        ? localStorage.getItem(process.env.NEXT_PUBLIC_AUTH_TOKEN_KEY || 'lb-frozen-auth-token')
        : null;
      
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'x-publishable-api-key': publishableKey || '',
      };
      
      if (authToken) {
        headers['Authorization'] = `Bearer ${authToken}`;
      }
      
      const response = await fetch(`${backendUrl}/store/membership-promo/apply`, {
        method: 'POST',
        headers,
        credentials: 'include', // Include session cookies
        body: JSON.stringify({ cart_id: cart.id }),
      });
      
      const data = await response.json();
      
      if (!response.ok || !data.success) {
        setPromoError(data.message || t("promo.applyFailed"));
        return;
      }
      
      const promo = data.cart?.metadata;
      setAppliedPromo({
        code: promo?.applied_membership_promo_name || t("memberPromoFallback"),
        type: promo?.applied_membership_promo_type || 'percentage',
        value: promo?.applied_membership_promo_value || 0,
        discount: promo?.applied_membership_promo_discount || 0,
      });
      showToast(t("promo.applySuccess"), 'success');
      
      // Refresh cart to get updated totals
      await refreshCart();
    } catch (error) {
      console.error('Apply promo error:', error);
      setPromoError(t("promo.applyFailed"));
    } finally {
      setApplyingPromo(false);
    }
  };

  const removePromo = async () => {
    if (!cart?.id) return;
    
    try {
      // Call Medusa backend directly with credentials
      const backendUrl = process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL || 'http://localhost:9000';
      const publishableKey = process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_API_KEY;
      
      // Get auth token from localStorage
      const authToken = typeof window !== 'undefined' 
        ? localStorage.getItem(process.env.NEXT_PUBLIC_AUTH_TOKEN_KEY || 'lb-frozen-auth-token')
        : null;
      
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'x-publishable-api-key': publishableKey || '',
      };
      
      if (authToken) {
        headers['Authorization'] = `Bearer ${authToken}`;
      }
      
      const response = await fetch(`${backendUrl}/store/membership-promo/remove`, {
        method: 'POST',
        headers,
        credentials: 'include', // Include session cookies
        body: JSON.stringify({ cart_id: cart.id }),
      });
      
      const data = await response.json();
      
      if (response.ok && data.success) {
        setAppliedPromo(null);
        showToast(t("promo.removed"), 'info');
        
        // Refresh cart to get updated totals
        await refreshCart();
      } else {
        showToast(data.message || t("promo.removeFailed"), 'error');
      }
    } catch (error) {
      console.error('Remove promo error:', error);
      showToast(t("promo.removeFailed"), 'error');
    }
  };

  const cartItems = cart?.items || [];

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-100">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-lb-panel mx-auto mb-4"></div>
          <p className="text-lb-muted">{t("loading")}</p>
        </div>
      </div>
    );
  }

  // cart.subtotal includes shipping; the HIDDEN_SHIPPING UI flag hides the
  // line but leaves shipping baked into the cart total — use item_subtotal
  // (items only) so what the user sees adds up.
  const subtotal = cart?.item_subtotal || 0;
  const shipping = 0; // Free shipping
  
  // Calculate discount from promo (from cart metadata or local state)
  const discountAmount = cart?.metadata?.applied_membership_promo_discount || appliedPromo?.discount || 0;
  
  const total = subtotal - discountAmount + shipping;

  return (
    <div className="relative">
      {/* Border vertical yang nyambung dari navbar */}
      <div className="hidden lg:block absolute left-0 right-0 top-0 bottom-0 mx-auto pr-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 h-full">
          <div className="lg:col-span-2 border-r border-lb-line" />
        </div>
      </div>

      {/* Content */}
      <div className="relative mx-auto px-4 lg:px-0 lg:pr-6 pt-4 pb-12 lg:pb-16">
        <div className="flex items-center align-middle justify-between mb-6 lg:mb-8 lg:ml-10 lg:mr-8">
          <h1 className="text-xl lg:text-3xl font-bold text-lb-navy">
            {t("title", { count: cartItems.length })}
          </h1>
          {cartItems.length > 0 && (
            <button 
              className="text-sm lg:text-base text-red-600 font-medium hover:text-red-700 transition-colors"
              onClick={() => setClearAllDialogOpen(true)}
            >
              {t("clearAll")}
            </button>
          )}
          <div className=""></div>
        </div>
        
        {cartItems.length === 0 ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
            {/* Left Column - Empty Cart Illustration */}
            <div className="lg:col-span-2 lg:border lg:border-lb-line flex flex-col items-center justify-center py-16 lg:py-24">
              <Image
                src="/illustration-cart-empty.png"
                alt={t("empty.imageAlt")}
                width={200}
                height={200}
                className="mb-6"
              />
              <h2 className="text-xl lg:text-2xl font-bold text-lb-navy mb-2">{t("empty.title")}</h2>
              <p className="text-lb-muted mb-6">{t("empty.description")}</p>
              <button
                onClick={() => router.push("/")}
                className="border border-lb-line text-lb-muted px-6 py-2.5 rounded-xs hover:bg-lb-paper transition-colors font-medium"
              >
                {t("empty.exploreProducts")}
              </button>
            </div>

            {/* Right Column - Order Summary */}
            <div className="lg:col-span-1">
              <div className="bg-lb-paper rounded-xs p-4 lg:p-6 sticky top-4">
                {/* Shipping Address - Only show if authenticated and has addresses */}
                {isAuthenticated && customer?.addresses && customer.addresses.length > 0 && (
                  <div className="flex items-start gap-3 pb-4 border-b border-lb-line mb-4">
                    <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center border border-lb-line">
                      <svg className="w-5 h-5 text-lb-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                    </div>
                    <div className="flex-1">
                      <p className="font-medium text-lb-navy">{t("shippingTo")}</p>
                      <p className="text-sm text-lb-muted">
                        {(() => {
                          const defaultAddress = customer.addresses.find(a => a.is_default_shipping) || customer.addresses[0];
                          const parts = [
                            defaultAddress.city,
                            defaultAddress.province,
                            defaultAddress.address_1
                          ].filter(Boolean);
                          return parts.join(", ") || t("selectDeliveryAddress");
                        })()}
                      </p>
                    </div>
                    <button className="text-lb-steel">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>
                  </div>
                )}

                {/* Order Summary */}
                <div className={isAuthenticated && customer?.addresses && customer.addresses.length > 0 ? "" : "pt-0"}>
                  <h3 className="font-semibold text-lb-navy mb-4">{tSummary("title")}</h3>
                  
                  <div className="space-y-3 text-sm">
                    <div className="flex justify-between">
                      <span className="text-lb-muted">{tSummary("subtotalItems", { count: 0 })}</span>
                      <span className="font-medium">RM0.00</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-lb-muted flex items-center gap-1">
                        {tSummary("savings")}
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <circle cx="12" cy="12" r="10" strokeWidth={1.5} />
                          <path strokeLinecap="round" strokeWidth={1.5} d="M12 16v-4m0-4h.01" />
                        </svg>
                      </span>
                      <span className="font-medium text-green-600">-RM0.00</span>
                    </div>
                    {/* HIDDEN_SHIPPING: see other HIDDEN_SHIPPING blocks in this file. */}
                    {false && (
                      <div className="flex justify-between border-t border-lb-line pt-3">
                        <span className="text-lb-muted">{tSummary("shipping")}</span>
                        <span className="font-medium text-green-600">RM0</span>
                      </div>
                    )}
                  </div>

                  <div className="flex justify-between items-center mt-4 pt-4 border-t border-lb-line">
                    <span className="font-semibold text-lb-navy">{tSummary("estimatedTotal")}</span>
                    <span className="text-xl font-bold text-lb-panel">RM0.00</span>
                  </div>

                  <button
                    disabled
                    className="w-full mt-4 py-3.5 rounded-xs font-medium text-white bg-lb-red opacity-50 cursor-not-allowed"
                  >
                    {t("proceedToCheckout")}
                  </button>

                  <p className="text-xs text-lb-muted text-center mt-3 flex items-center justify-center gap-1">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <circle cx="12" cy="12" r="10" strokeWidth={1.5} />
                      <path strokeLinecap="round" strokeWidth={1.5} d="M12 16v-4m0-4h.01" />
                    </svg>
                    {tSummary("promoCoinHint")}
                  </p>
                </div>

                {/* Premium Member Banner */}
                <div className="mt-6 bg-lb-panel rounded-xs p-4 text-white relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-24 h-24 opacity-20">
                    <svg viewBox="0 0 100 100" fill="currentColor">
                      <circle cx="80" cy="20" r="60" />
                    </svg>
                  </div>
                  <span className="inline-block bg-yellow-400 text-yellow-900 text-xs font-semibold px-3 py-1 rounded-xs mb-2">
                    {t("premium.badge")}
                  </span>
                  <h4 className="font-semibold mb-1">{t("premium.title")}</h4>
                  <p className="text-sm text-white/80 mb-3">{t("premium.description")}</p>
                  <button className="bg-white text-lb-navy px-4 py-2 rounded-xs text-sm font-medium hover:bg-lb-paper transition-colors">
                    {t("premium.learnMore")}
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
            {/* Left Column - Cart Items */}
            <div className="lg:col-span-2 lg:border lg:border-lb-line">
              <div className="space-y-6 px-4 py-4 lg:px-6 lg:py-6">
                {cartItems.map((item) => {
                  const variant = item.variant;
                  const product = variant?.product;
                  const unitPrice = item.unit_price || 0;
                  // Server re-pricing (sync-prices / cart-updated) stores the
                  // price before metadata discount / wholesale tier in
                  // metadata.original_unit_price — same strike-through rule as
                  // the product card & detail page.
                  const originalPrice =
                    Number(item.metadata?.original_unit_price || 0) || unitPrice;
                  const isBulkPrice = Boolean(item.metadata?.is_bulk_price);

                  return (
                    <div
                      key={item.id}
                      className="flex items-start lg:items-center gap-3 lg:gap-6 bg-white lg:bg-transparent p-4 lg:p-0 rounded-xs lg:rounded-none border lg:border-0 border-lb-line"
                    >
                      {/* Product Image */}
                      <div className="w-20 h-20 lg:w-65 lg:h-50 bg-lb-paper rounded-xs lg:rounded-xs flex items-center justify-center shrink-0 overflow-hidden">
                        {product?.thumbnail ? (
                          <Image
                            src={product.thumbnail}
                            alt={item.title}
                            width={100}
                            height={100}
                            className="object-contain"
                          />
                        ) : (
                          <div className="text-lb-steel text-xs lg:text-sm">{t("noImage")}</div>
                        )}
                      </div>

                      {/* Product Details */}
                      <div className="flex-1 flex flex-col justify-between min-h-20 lg:min-h-50">
                        <div>
                          <h3 className="text-base lg:text-xl font-semibold text-lb-navy mb-2 lg:mb-4">
                            {item.title}
                          </h3>
                          
                          {/* Variant Info */}
                          {variant?.title && variant.title !== "Default Variant" && (
                            <div className="px-3 lg:px-4 py-2 lg:py-2.5 border border-lb-line rounded-xs text-xs lg:text-sm bg-white inline-block">
                              {variant.title}
                            </div>
                          )}
                        </div>

                        {/* Price and Quantity Row */}
                        <div className="flex items-center justify-between mt-auto">
                          {/* Price */}
                          <div>
                            <div className="text-lg lg:text-2xl font-bold text-lb-navy mb-0.5 lg:mb-1">
                              RM{(unitPrice / 100).toFixed(2)}
                            </div>
                            {originalPrice > unitPrice && (
                              <div className="text-xs lg:text-sm text-red-500 line-through">
                                RM{(originalPrice / 100).toFixed(2)}
                              </div>
                            )}
                            {isBulkPrice && (
                              <div className="text-[10px] lg:text-xs text-green-700 font-medium">
                                {t("wholesalePrice")}
                              </div>
                            )}
                          </div>

                          {/* Quantity Controls */}
                          <div className="flex items-center gap-2 lg:gap-4">
                            {item.quantity > 1 ? (
                              <button 
                                onClick={() => handleQuantityChange(item.id, item.quantity - 1)}
                                className="w-8 h-8 lg:w-10 lg:h-10 bg-lb-paper rounded-xs lg:rounded-xs flex items-center justify-center hover:bg-lb-line transition-colors"
                              >
                                <span className="text-lg lg:text-xl text-lb-muted">−</span>
                              </button>
                            ) : (
                              <button
                                onClick={() => openRemoveDialog({
                                  id: item.id,
                                  title: item.title,
                                  price: unitPrice,
                                  image: product?.thumbnail,
                                })}
                                className="w-8 h-8 lg:w-10 lg:h-10 bg-red-50 rounded-xs lg:rounded-xs flex items-center justify-center hover:bg-red-100 transition-colors"
                              >
                                <svg className="w-4 h-4 lg:w-5 lg:h-5 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                </svg>
                              </button>
                            )}
                            <span className="text-sm lg:text-lg font-medium w-6 lg:w-8 text-center">
                              {item.quantity}
                            </span>
                            <button 
                              onClick={() => handleQuantityChange(item.id, item.quantity + 1)}
                              className="w-8 h-8 lg:w-10 lg:h-10 bg-lb-paper rounded-xs lg:rounded-xs flex items-center justify-center hover:bg-lb-line transition-colors"
                            >
                              <span className="text-lg lg:text-xl text-lb-muted">+</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

          {/* Right Column - Order Summary */}
          <div className="lg:col-span-1">
            <div className="bg-lb-paper rounded-xs p-3 lg:p-4 mb-4">
              {/* Shipping Address - Only show if authenticated and has addresses */}
              {isAuthenticated && customer?.addresses && customer.addresses.length > 0 && (
                <div className="bg-white rounded-xs p-4 mb-4">
                  <button
                    onClick={() => setIsShippingOpen(!isShippingOpen)}
                    className="w-full flex items-start gap-3 text-left"
                  >
                    <div className="w-10 h-10 bg-lb-paper rounded-full flex items-center justify-center shrink-0 mt-1">
                      <svg
                        className="w-5 h-5 text-lb-muted"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                        />
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                        />
                      </svg>
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <h3 className="font-semibold text-lb-navy">
                          {t("shippingTo")}
                        </h3>
                        <svg
                          className={`w-5 h-5 text-lb-steel transition-transform ${
                            isShippingOpen ? "rotate-180" : ""
                          }`}
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M19 9l-7 7-7-7"
                          />
                        </svg>
                      </div>
                      <p className="text-sm text-lb-muted mt-1">
                        {(() => {
                          const defaultAddress = customer.addresses.find(a => a.is_default_shipping) || customer.addresses[0];
                          const parts = [
                            defaultAddress.city,
                            defaultAddress.province,
                            defaultAddress.address_1
                          ].filter(Boolean);
                          return parts.join(", ") || t("noAddressSelected");
                        })()}
                      </p>
                    </div>
                  </button>
                </div>
              )}

              {/* Promo Code Section - Members Only */}
              {isAuthenticated ? (
                <div className="bg-lb-paper rounded-xs p-4 mb-4">
                  <h3 className="font-semibold text-lb-navy mb-3">{t("promo.title")}</h3>
                  <p className="text-sm text-lb-muted mb-3">
                    {t("promo.description")}
                  </p>
                  <button
                    onClick={applyPromo}
                    disabled={applyingPromo || appliedPromo}
                    className="w-full px-6 py-2.5 bg-lb-panel text-white rounded-xs font-medium hover:bg-lb-navy-deep disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    {applyingPromo ? t("promo.applying") : appliedPromo ? t("promo.applied") : t("promo.applyButton")}
                  </button>
                  {promoError && (
                    <p className="text-red-500 text-sm mt-2">{promoError}</p>
                  )}
                  {appliedPromo && (
                    <div className="bg-green-50 border border-green-200 rounded-xs p-3 mt-3">
                      <div className="flex justify-between items-center">
                        <div>
                          <p className="text-green-800 font-medium">{appliedPromo.code}</p>
                          <p className="text-green-600 text-sm">
                            {appliedPromo.type === 'percentage'
                              ? t("promo.percentOff", { value: appliedPromo.value })
                              : t("promo.amountOff", { amount: (appliedPromo.value / 100).toFixed(2) })
                            }
                          </p>
                        </div>
                        <button
                          onClick={removePromo}
                          className="text-red-500 hover:text-red-700 text-sm font-medium"
                        >
                          {t("remove")}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="bg-lb-paper border border-lb-sky rounded-xs p-4 mb-4">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 bg-lb-sky/40 rounded-full flex items-center justify-center shrink-0">
                      <svg className="w-5 h-5 text-lb-cold" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                      </svg>
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-lb-panel mb-1">{t("memberPerks.title")}</h3>
                      <p className="text-lb-cold text-sm mb-3">
                        {t("memberPerks.description")}
                      </p>
                      <button
                        onClick={() => router.push('/login?redirect=/cart')}
                        className="inline-flex items-center gap-2 bg-lb-panel text-white px-4 py-2 rounded-xs text-sm font-medium hover:bg-lb-navy-deep transition-colors"
                      >
                        {t("memberPerks.joinButton")}
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                        </svg>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Purchase-with-purchase offers */}
              <PWPOffers
                cartKey={`${cart?.id}:${cartItems.map((i) => `${i.id}x${i.quantity}`).join(",")}:${subtotal}`}
                onApplied={refreshCart}
              />

              {/* Order Summary */}
              <div className="bg-white rounded-xs p-6">
                <h3 className="font-bold text-lb-navy text-lg mb-6">
                  {tSummary("title")}
                </h3>

                <div className="space-y-4 mb-4">
                  <div className="flex justify-between text-lb-muted">
                    <span>{tSummary("subtotalItems", { count: cartItems.length })}</span>
                    <span className="font-medium">RM{(subtotal / 100).toFixed(2)}</span>
                  </div>

                  {appliedPromo && discountAmount > 0 && (
                    <div className="flex justify-between text-green-600">
                      <span>
                        {t("discount", { code: appliedPromo.code })}
                      </span>
                      <span className="font-medium">-RM{(discountAmount / 100).toFixed(2)}</span>
                    </div>
                  )}

                  <div className="border-t border-dotted border-lb-line my-4"></div>

                  {/* HIDDEN_SHIPPING: client handles delivery manually offline,
                      so no shipping cost is shown. Restore by flipping the flag. */}
                  {false && (
                    <div className="flex justify-between text-lb-muted">
                      <span>{tSummary("shipping")}</span>
                      <span className="font-medium text-green-600">
                        {t("freeShipping")}
                      </span>
                    </div>
                  )}
                </div>

                <div className="border-t border-dotted border-lb-line pt-4 mb-6">
                  <div className="flex justify-between items-center">
                    <span className="text-lb-muted font-semibold">
                      {tSummary("estimatedTotal")}
                    </span>
                    <span className="text-2xl font-bold text-lb-panel">
                      RM{(total / 100).toFixed(2)}
                    </span>
                  </div>
                </div>

                {/* Checkout Button */}
                <button
                  onClick={() => {
                    router.push("/checkout");
                  }}
                  className="w-full py-3.5 rounded-xs font-semibold text-white mb-3"
                  style={{
                    background: "#E8453C",
                  }}
                >
                  {t("proceedToCheckout")}
                </button>

                <div className="flex items-start gap-2 text-xs text-lb-muted">
                  <svg
                    className="w-4 h-4 shrink-0 mt-0.5"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path
                      fillRule="evenodd"
                      d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                      clipRule="evenodd"
                    />
                  </svg>
                  <span>
                    {tSummary("promoCoinHint")}
                  </span>
                </div>
              </div>
            </div>

            {/* Premium Banner */}
            <div
              className="mt-4 rounded-xs p-6 relative overflow-hidden"
              style={{
                background:
                  "#1D5EA8",
              }}
            >
              <div className="relative z-10">
                <div className="inline-block bg-yellow-400 text-lb-navy text-xs font-bold px-3 py-1 rounded-xs mb-3">
                  {t("premium.badge")}
                </div>
                <h4 className="text-white font-bold text-lg mb-1">
                  {t("premium.title")}
                </h4>
                <p className="text-white/80 text-sm mb-4">
                  {t("premium.description")}
                </p>
                <button className="bg-white text-lb-navy px-6 py-2 rounded-xs text-sm font-semibold hover:bg-lb-paper transition-colors">
                  {t("premium.learnMore")}
                </button>
              </div>

              {/* Decorative circles */}
              <div className="absolute -right-8 -bottom-8 w-32 h-32 bg-white/10 rounded-full"></div>
              <div className="absolute -right-4 top-4 w-20 h-20 bg-white/10 rounded-full"></div>
            </div>
          </div>
          </div>
        )}
      </div>

      {/* Remove Item Dialog */}
      <Dialog open={removeDialogOpen} onOpenChange={setRemoveDialogOpen}>
        <DialogContent className="sm:max-w-md p-6 rounded-xs">
          <DialogTitle className="sr-only">{t("removeDialog.srTitle")}</DialogTitle>
          <div className="flex flex-col items-center text-center">
            {/* Close Button */}
            <button
              onClick={() => setRemoveDialogOpen(false)}
              className="absolute right-4 top-4 text-lb-steel hover:text-lb-muted"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>

            {/* Illustration */}
            <div className="mb-6">
              <Image
                src="/illustration-remove-cart.png"
                alt={t("removeDialog.imageAlt")}
                width={200}
                height={160}
                className="mx-auto"
              />
            </div>

            {/* Title */}
            <h2 className="text-2xl font-bold text-lb-navy mb-2">{t("removeDialog.title")}</h2>
            <p className="text-lb-muted mb-6">
              {t("removeDialog.description")}
            </p>

            {/* Product Info */}
            {itemToRemove && (
              <div className="w-full bg-lb-paper rounded-xs p-4 flex items-center gap-4 mb-6">
                <div className="w-16 h-16 bg-white rounded-xs flex items-center justify-center overflow-hidden shrink-0">
                  {itemToRemove.image ? (
                    <Image
                      src={itemToRemove.image}
                      alt={itemToRemove.title}
                      width={60}
                      height={60}
                      className="object-contain"
                    />
                  ) : (
                    <div className="text-lb-steel text-xs">{t("noImage")}</div>
                  )}
                </div>
                <div className="text-left">
                  <p className="font-medium text-lb-navy line-clamp-1">{itemToRemove.title}</p>
                  <p className="text-lg font-bold text-lb-navy">RM{(itemToRemove.price / 100).toFixed(2)}</p>
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="w-full space-y-3">
              <button
                onClick={() => itemToRemove && handleRemoveItem(itemToRemove.id)}
                className="w-full py-3.5 rounded-xs font-medium text-white bg-lb-red hover:bg-lb-red-dark transition-colors"
              >
                {t("remove")}
              </button>
              <button
                onClick={() => setRemoveDialogOpen(false)}
                className="w-full py-3.5 rounded-xs font-medium text-lb-muted border border-lb-line hover:bg-lb-paper transition-colors"
              >
                {t("removeDialog.cancel")}
              </button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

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
              <svg className="w-10 h-10 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </div>

            <h2 className="text-xl font-bold text-lb-navy mb-2">{t("clearDialog.title")}</h2>
            <p className="text-lb-muted mb-6">
              {t("clearDialog.description", { count: cartItems.length })}
            </p>

            <div className="space-y-3">
              <button
                onClick={handleClearAll}
                disabled={clearingAll}
                className="w-full py-3.5 rounded-xs font-medium text-white bg-red-600 hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {clearingAll ? (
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
                disabled={clearingAll}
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
