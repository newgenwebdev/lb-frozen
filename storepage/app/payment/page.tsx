"use client";

import { useEffect, useCallback, useState, useRef } from "react";
import { useTranslations } from "next-intl";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { loadStripe } from "@stripe/stripe-js";
import {
  Elements,
  PaymentElement,
  useStripe,
  useElements,
} from "@stripe/react-stripe-js";
import { CheckoutStepper } from "@/components/shared/CheckoutStepper";
import { OrderSummary } from "@/components/shared/OrderSummary";
import { AddAddressDialog } from "@/components/AddAddressDialog";
import { AddCardDialog } from "@/components/AddCardDialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuthContext } from "@/lib/AuthContext";
import { useCartQuery } from "@/lib/queries";
import { completeCart, updateCart, clearStoredCartId, syncCartPrices, applyCoupon, removeCoupon } from "@/lib/api/cart";
import { initializeStripePayment, payWithSavedCard } from "@/lib/api/payment";
import { getCardBrandName, type SavedPaymentMethod } from "@/lib/api/payment-methods";
import type { Address } from "@/lib/api/types";
import { usePaymentStore, useCartStore, useCheckoutStore, clearPersistedCheckout } from "@/lib/stores";
import { usePaymentMethodsQuery } from "@/lib/queries";

// Initialize Stripe
const stripePromise = loadStripe(
  process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || ""
);

// Stripe Payment Form Component
function StripePaymentForm({
  onSuccess,
  onError,
  isProcessing,
  setIsProcessing,
  saveCard,
}: {
  onSuccess: (orderId: string, displayId?: number) => void;
  onError: (error: string) => void;
  isProcessing: boolean;
  setIsProcessing: (processing: boolean) => void;
  saveCard: boolean;
}) {
  const t = useTranslations("Payment");
  const stripe = useStripe();
  const elements = useElements();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!stripe || !elements) {
      return;
    }

    setIsProcessing(true);
    onError("");

    try {
      // Confirm the payment
      const { error: stripeError, paymentIntent } = await stripe.confirmPayment({
        elements,
        confirmParams: {
          return_url: `${window.location.origin}/orders`,
        },
        redirect: "if_required",
      });

      if (stripeError) {
        onError(stripeError.message || t("errors.paymentFailed"));
        setIsProcessing(false);
        return;
      }

      // Handle various successful payment statuses
      // "requires_capture" happens when capture_method is "manual" (Medusa default)
      // "succeeded" happens when capture_method is "automatic"
      // "processing" happens for async payment methods
      if (paymentIntent?.status === "succeeded" || paymentIntent?.status === "processing" || paymentIntent?.status === "requires_capture") {
        // Complete the cart to create the order
        const result = await completeCart();
        if (result.order) {
          onSuccess(result.order.id, result.order.display_id);
        }
      } else {
        console.error("Unexpected payment status:", paymentIntent?.status);
        onError(t("errors.paymentNotCompleted"));
      }
    } catch (err: any) {
      console.error("Payment error:", err);
      onError(err.message || t("errors.paymentFailedRetry"));
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="border border-lb-line rounded-xs p-4 bg-white">
        <PaymentElement
          options={{
            layout: "tabs",
          }}
        />
      </div>
      <button
        type="submit"
        disabled={!stripe || isProcessing}
        className="w-full mt-4 py-3 rounded-xs font-semibold text-white disabled:opacity-50 disabled:cursor-not-allowed"
        style={{
          background: "#E8453C",
        }}
      >
        {isProcessing ? (
          <span className="flex items-center justify-center gap-2">
            <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
            </svg>
            {t("processingPayment")}
          </span>
        ) : (
          t("payNow")
        )}
      </button>
    </form>
  );
}

export default function PaymentPage() {
  const t = useTranslations("Payment");
  const tCheckout = useTranslations("Checkout");
  const tNavbar = useTranslations("Navbar");
  const tHome = useTranslations("Home");
  const router = useRouter();
  const queryClient = useQueryClient();
  const { customer, loading: authLoading } = useAuthContext();
  const { data: cart, isLoading: paymentLoading } = useCartQuery();
  const { clearCart } = useCartStore();
  const processing = false; // Will be managed by local state
  
  // React Query for payment methods
  const { data: fetchedCards = [], isLoading: queryLoadingCards, refetch: refetchCards } = usePaymentMethodsQuery();
  
  // Get payment state from store
  const {
    selectedPaymentMethod,
    selectedCard,
    savedCards,
    loadingCards,
    saveCard,
    selectedBillingAddress,
    promoCode,
    isProcessingPayment,
    addCardDialogOpen,
    stripeClientSecret,
    paymentCollectionId,
    paymentError,
    initializingStripe,
    completedOrder,
    guestEmail,
    guestBillingAddress,
    guestAddressError,
    // Actions
    setSelectedPaymentMethod,
    setSelectedCard,
    setSavedCards,
    setLoadingCards,
    setSaveCard,
    setSelectedBillingAddress,
    setPromoCode,
    setIsProcessingPayment,
    setAddCardDialogOpen,
    setStripeClientSecret,
    setPaymentCollectionId,
    setPaymentError,
    setInitializingStripe,
    setCompletedOrder,
    setGuestEmail,
    setGuestBillingAddress,
    setGuestAddressError,
    reset: resetPaymentStore,
  } = usePaymentStore();
  
  // Get checkout store reset
  const resetCheckoutStore = useCheckoutStore((state) => state.resetCheckout);
  
  // Helper function to clear cart completely after order success
  const clearCartAfterOrder = useCallback(() => {
    // Clear localStorage cart ID
    clearStoredCartId();
    // Clear Zustand cart store
    clearCart();
    // Clear checkout store (guest address form, selected shipping, etc.)
    resetCheckoutStore();
    clearPersistedCheckout(); // Also clear localStorage
    // Invalidate React Query cart cache
    queryClient.invalidateQueries({ queryKey: ['cart'] });
    queryClient.removeQueries({ queryKey: ['cart'] });
  }, [clearCart, queryClient, resetCheckoutStore]);
  
  // IMPORTANT: Reset completedOrder if user navigates to payment page with a valid cart
  // This prevents showing stale success screen from previous order
  useEffect(() => {
    if (!paymentLoading && cart && cart.items && cart.items.length > 0 && completedOrder) {
      // User has items in cart but we're showing success from previous order - reset it
      setCompletedOrder(null);
    }
  }, [paymentLoading, cart, completedOrder, setCompletedOrder]);
  
  // Sync fetched cards to store and auto-select
  useEffect(() => {
    if (!queryLoadingCards && customer && fetchedCards.length > 0) {
      // Only update if cards actually changed
      if (JSON.stringify(savedCards) !== JSON.stringify(fetchedCards)) {
        setSavedCards(fetchedCards as SavedPaymentMethod[]);
      }
      // Auto-select first card if available and none selected
      if (!selectedCard && fetchedCards[0]?.id) {
        setSelectedCard(fetchedCards[0].id);
      }
      if (selectedPaymentMethod !== "saved") {
        setSelectedPaymentMethod("saved");
      }
    } else if (!queryLoadingCards && customer && fetchedCards.length === 0) {
      if (selectedPaymentMethod !== "new") {
        setSelectedPaymentMethod("new");
      }
    }
  }, [fetchedCards, queryLoadingCards, customer, savedCards, selectedCard, selectedPaymentMethod]);

  // Initialize Stripe payment
  const initializeNewCardPayment = async (emailForGuest?: string) => {
    if (stripeClientSecret || initializingStripe) return;
    
    setInitializingStripe(true);
    setPaymentError(null);
    
    try {
      // Make sure cart has email (for guest or logged-in user)
      const emailToUse = customer?.email || emailForGuest || guestEmail;
      if (cart && !cart.email && emailToUse) {
        await updateCart({ email: emailToUse });
      }
      
      // For guest, also set billing address
      if (!customer && guestBillingAddress.first_name) {
        await updateCart({
          billing_address: {
            ...guestBillingAddress,
            country_code: guestBillingAddress.country_code.toLowerCase(),
          },
        });
      }
      
      // Initialize Stripe payment
      const { clientSecret, paymentCollectionId: pcId } = await initializeStripePayment();
      setStripeClientSecret(clientSecret);
      setPaymentCollectionId(pcId);
    } catch (error: any) {
      console.error("Failed to initialize payment:", error);
      setPaymentError(error.message || t("errors.initFailed"));
    } finally {
      setInitializingStripe(false);
    }
  };

  // When user selects "new card", initialize payment automatically — but only
  // ONCE per cart. On failure we show the error + "Try Again" button instead of
  // re-firing (previously the effect re-ran on every failure, creating an
  // endless request loop and a new payment collection per iteration).
  const autoInitCartRef = useRef<string | null>(null);
  useEffect(() => {
    if (
      selectedPaymentMethod === "new" &&
      !stripeClientSecret &&
      !initializingStripe &&
      cart?.id &&
      customer &&
      autoInitCartRef.current !== cart.id
    ) {
      autoInitCartRef.current = cart.id;
      initializeNewCardPayment();
    }
  }, [selectedPaymentMethod, stripeClientSecret, initializingStripe, cart?.id, customer]);

  // For guest users, set payment method to "new" automatically
  useEffect(() => {
    if (!customer && !authLoading) {
      if (selectedPaymentMethod !== "new") {
        setSelectedPaymentMethod("new");
      }
      if (loadingCards) {
        setLoadingCards(false);
      }
    }
  }, [customer, authLoading, selectedPaymentMethod, loadingCards, setSelectedPaymentMethod]);

  // Redirect to cart if cart is empty (but not if we just completed an order)
  useEffect(() => {
    if (!paymentLoading && cart && cart.items.length === 0 && !completedOrder) {
      router.push("/cart");
    }
  }, [paymentLoading, cart, router, completedOrder]);

  // Get customer name for display
  const customerName = customer
    ? [customer.first_name, customer.last_name].filter(Boolean).join(" ") || tNavbar("user")
    : tNavbar("guest");

  // Get customer addresses for billing
  const addresses = customer?.addresses || customer?.shipping_addresses || [];

  // Gate the entire page on this. The /payment page auto-sets cart email +
  // shipping/billing address, which triggers Medusa's internal price
  // recompute. Medusa resolves the customer's role from `customer.groups`
  // (can drift across multiple group memberships); our subscriber and
  // sync-prices route both read the authoritative
  // `customer.metadata.pricing_role` instead. We run the full sequence here
  // before unblocking the UI so the user never sees a transient wrong price.
  const [pricesSynced, setPricesSynced] = useState(false);
  const syncedCartIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!cart?.id) return;
    if (paymentLoading) return;
    if (syncedCartIdRef.current === cart.id) return;

    syncedCartIdRef.current = cart.id;

    void (async () => {
      try {
        // 1. Set email on cart for logged-in customer (so order is associated).
        if (customer?.email && !cart.email) {
          await updateCart({ email: customer.email });
        }

        // 2. Default the shipping + billing address to the customer's first
        //    address. Skipped for guests (they fill the form manually) and
        //    when a billing address is already selected.
        if (addresses.length > 0 && !selectedBillingAddress) {
          const defaultAddress = addresses[0];
          setSelectedBillingAddress(defaultAddress.id || "address1");
          const addressPayload = {
            first_name: defaultAddress.first_name || "",
            last_name: defaultAddress.last_name || "",
            address_1: defaultAddress.address_1 || "",
            address_2: defaultAddress.address_2 || "",
            city: defaultAddress.city || "",
            province: defaultAddress.province || "",
            postal_code: defaultAddress.postal_code || "",
            country_code: defaultAddress.country_code || "my",
            phone: defaultAddress.phone || "",
          };
          await updateCart({
            shipping_address: addressPayload,
            billing_address: addressPayload,
          });
        }

        // 3. Force re-price using the authoritative resolver (reads
        //    customer.metadata.pricing_role). Repairs any drift from step 1/2.
        await syncCartPrices();

        // 4. Refetch cart so the order summary renders the corrected total.
        await queryClient.invalidateQueries({ queryKey: ["cart"] });
      } catch (err) {
        console.error("Failed to prepare payment cart:", err);
      } finally {
        setPricesSynced(true);
      }
    })();
  }, [cart?.id, paymentLoading, customer?.email, addresses, selectedBillingAddress, queryClient, setSelectedBillingAddress]);

  // Calculate totals from cart. cart.subtotal includes shipping; use
  // item_subtotal so the row stays items-only while HIDDEN_SHIPPING is on.
  const cartItems = cart?.items || [];
  const subtotal = cart?.item_subtotal ? cart.item_subtotal / 100 : 0;
  
  // Get discount from cart.discount_total OR from membership promo in metadata
  const membershipPromoDiscount = cart?.metadata?.applied_membership_promo_discount 
    ? Number(cart.metadata.applied_membership_promo_discount) / 100 
    : 0;
  const discountTotal = (cart?.discount_total ? cart.discount_total / 100 : 0) + membershipPromoDiscount;
  
  const shippingCost = cart?.shipping_total ? cart.shipping_total / 100 : 0;

  const total = cart?.total
    ? (cart.total / 100) - membershipPromoDiscount
    : subtotal - discountTotal + shippingCost;

  // Handle payment submission with saved card
  const handlePayment = async () => {
    if (selectedPaymentMethod === "saved" && selectedCard) {
      try {
        setIsProcessingPayment(true);
        setPaymentError(null);
        
        // IMPORTANT: Set email on cart before payment - this associates order with customer
        if (customer?.email && cart && !cart.email) {
          await updateCart({ email: customer.email });
        }
        
        // Make sure address is set before payment - only send valid Medusa fields
        const selectedAddress = addresses.find((a: any) => a.id === selectedBillingAddress) || addresses[0];
        if (selectedAddress) {
          await updateCart({
            shipping_address: {
              first_name: selectedAddress.first_name || "",
              last_name: selectedAddress.last_name || "",
              address_1: selectedAddress.address_1 || "",
              address_2: selectedAddress.address_2 || "",
              city: selectedAddress.city || "",
              province: selectedAddress.province || "",
              postal_code: selectedAddress.postal_code || "",
              country_code: selectedAddress.country_code || "my",
              phone: selectedAddress.phone || "",
            },
            billing_address: {
              first_name: selectedAddress.first_name || "",
              last_name: selectedAddress.last_name || "",
              address_1: selectedAddress.address_1 || "",
              address_2: selectedAddress.address_2 || "",
              city: selectedAddress.city || "",
              province: selectedAddress.province || "",
              postal_code: selectedAddress.postal_code || "",
              country_code: selectedAddress.country_code || "my",
              phone: selectedAddress.phone || "",
            }
          });
        }
        
        // Pay with saved card
        const result = await payWithSavedCard(selectedCard);
        
        if (result.success) {
          // Complete the cart to create the order
          const orderResult = await completeCart();
          if (orderResult.order) {
            // IMPORTANT: Clear cart completely to prevent "Could not delete all payment sessions" error
            // This clears localStorage, Zustand store, and React Query cache
            clearCartAfterOrder();
            
            // Calculate adjusted total with membership promo discount
            const membershipPromoDiscount = cart?.metadata?.applied_membership_promo_discount
              ? Number(cart.metadata.applied_membership_promo_discount)
              : 0;
            const adjustedTotal = Math.max(0, (cart?.total || 0) - membershipPromoDiscount);
            
            // Show success page instead of redirecting
            setCompletedOrder({
              id: orderResult.order.id,
              display_id: orderResult.order.display_id || 0,
              email: customer?.email || '',
              items: cart?.items.map(item => ({
                title: item.title || (item as any).product_title || t("productFallback"),
                thumbnail: item.thumbnail || null,
                quantity: item.quantity,
                total: item.total,
              })) || [],
              total: adjustedTotal,
              currency_code: (cart as any)?.region?.currency_code || 'myr',
              shipping_address: cart?.shipping_address ? {
                city: cart.shipping_address.city || '',
                province: cart.shipping_address.province || '',
                country_code: cart.shipping_address.country_code || 'my',
              } : null,
              metadata: cart?.metadata || null,
            });
          }
        } else if (result.requiresAction && result.clientSecret) {
          // 3D Secure required - need to handle this
          setPaymentError(t("errors.requires3ds"));
        } else {
          setPaymentError(result.error || t("errors.paymentNotCompleted"));
        }
      } catch (error: any) {
        console.error("Payment failed:", error);
        setPaymentError(error.message || t("errors.paymentFailedRetry"));
      } finally {
        setIsProcessingPayment(false);
      }
    }
  };

  // Handle promo code apply
  const [promoStatus, setPromoStatus] = useState<{ type: "error" | "success"; message: string } | null>(null);
  const [applyingPromo, setApplyingPromo] = useState(false);
  const appliedCouponCode = (cart?.metadata?.applied_coupon_code as string | undefined) || null;

  // After the cart total changes, a previously-initialized Stripe payment
  // session has the old amount — drop it so it is re-created for the new total.
  const resetStripeSessionForNewTotal = () => {
    if (stripeClientSecret) {
      setStripeClientSecret(null);
      setPaymentCollectionId(null);
      autoInitCartRef.current = null;
    }
  };

  const handleApplyPromo = async () => {
    const code = (promoCode || "").trim();
    if (!code) {
      setPromoStatus({ type: "error", message: t("promo.enterRequired") });
      return;
    }
    setApplyingPromo(true);
    setPromoStatus(null);
    try {
      await applyCoupon(code);
      await queryClient.invalidateQueries({ queryKey: ["cart"] });
      resetStripeSessionForNewTotal();
      setPromoStatus({ type: "success", message: t("promo.appliedMessage", { code: code.toUpperCase() }) });
      setPromoCode("");
    } catch (error: any) {
      setPromoStatus({ type: "error", message: error?.message || t("promo.invalid") });
    } finally {
      setApplyingPromo(false);
    }
  };

  const handleRemovePromo = async () => {
    setApplyingPromo(true);
    setPromoStatus(null);
    try {
      await removeCoupon();
      await queryClient.invalidateQueries({ queryKey: ["cart"] });
      resetStripeSessionForNewTotal();
    } catch (error: any) {
      setPromoStatus({ type: "error", message: error?.message || t("promo.removeFailed") });
    } finally {
      setApplyingPromo(false);
    }
  };

  if (paymentLoading || !pricesSynced) {
    return (
      <div className="flex items-center justify-center min-h-100">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-lb-panel mx-auto mb-4"></div>
          <p className="text-lb-muted">{t("preparingOrder")}</p>
        </div>
      </div>
    );
  }

  // Guest Order Success Page
  if (completedOrder) {
    const formatPrice = (amount: number) => {
      return `RM${(amount / 100).toFixed(2)}`;
    };

    const getCountryName = (code: string) => {
      const countries: Record<string, string> = {
        my: t("countries.my"),
        sg: t("countries.sg"),
        id: t("countries.id"),
      };
      return countries[code.toLowerCase()] || code.toUpperCase();
    };

    return (
      <div className="min-h-screen bg-white py-8 px-4">
        <div className="max-w-lg mx-auto">
          <div className="bg-white rounded-xs shadow-lg p-8">
            {/* Success Icon */}
            <div className="flex justify-center mb-6">
              <div className="w-32 h-32 bg-green-100 rounded-full flex items-center justify-center overflow-hidden">
                <Image
                  src="/Payment-icon.png"
                  alt={t("success.iconAlt")}
                  width={120}
                  height={120}
                  className="object-contain"
                />
              </div>
            </div>

            {/* Success Message */}
            <h1 className="text-2xl font-bold text-center text-lb-navy mb-2">
              {t("success.title")}
            </h1>
            <p className="text-center text-lb-muted mb-8">
              {t("success.subtitle")}
            </p>

            {/* Order Info Card */}
            <div className="bg-lb-paper rounded-xs p-4 mb-6">
              {(() => {
                // Get membership promo discount from metadata
                const membershipPromoDiscount = (completedOrder as any).metadata?.applied_membership_promo_discount
                  ? Number((completedOrder as any).metadata.applied_membership_promo_discount)
                  : 0;
                
                // Backend already includes membership promo in discount_total and subtracts from total
                // So we use completedOrder.total directly
                
                return completedOrder.items?.map((item, index) => (
                  <div key={index} className="flex items-center gap-4 mb-4 last:mb-0">
                    <div className="w-16 h-16 bg-white rounded-xs overflow-hidden shrink-0">
                      {item.thumbnail ? (
                        <Image
                          src={item.thumbnail}
                          alt={item.title}
                          width={64}
                          height={64}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full bg-lb-line flex items-center justify-center">
                          <span className="text-lb-steel text-xs">{t("success.noImage")}</span>
                        </div>
                      )}
                    </div>
                    <div className="flex-1">
                      <p className="text-xs text-lb-muted">{t("success.orderId", { id: completedOrder.display_id || completedOrder.id.slice(-8).toUpperCase() })}</p>
                      <p className="font-medium text-lb-navy">{item.title}</p>
                      <p className="text-lb-cold font-semibold">
                        {t("success.total", { amount: formatPrice(completedOrder.total ?? 0) })}
                      </p>
                      {membershipPromoDiscount > 0 && (
                        <p className="text-xs text-green-600">{t("success.saved", { amount: formatPrice(membershipPromoDiscount) })}</p>
                      )}
                    </div>
                  </div>
                ));
              })()}

              <div className="border-t border-lb-line pt-4 mt-4 space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2 text-lb-muted">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                    </svg>
                    <span>{t("paymentMethod")}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs bg-lb-sky/40 text-lb-panel px-2 py-0.5 rounded">VISA</span>
                    <span className="text-lb-navy font-medium">•••• 4242</span>
                  </div>
                </div>

                {completedOrder.shipping_address && (
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2 text-lb-muted">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                      <span>{t("success.shippingTo")}</span>
                    </div>
                    <span className="text-lb-navy">
                      {[
                        completedOrder.shipping_address.city,
                        completedOrder.shipping_address.province,
                        getCountryName(completedOrder.shipping_address.country_code)
                      ].filter(Boolean).join(', ')}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Email notification */}
            <p className="text-center text-sm text-lb-muted mb-6">
              {t.rich("success.confirmationSent", {
                email: completedOrder.email ?? "",
                emailTag: (chunks) => <span className="font-medium text-lb-muted">{chunks}</span>,
              })}
            </p>

            {/* Action Buttons */}
            <div className="flex gap-4">
              <button
                onClick={() => router.push('/')}
                className="flex-1 px-6 py-3 border border-lb-line rounded-xs font-semibold text-lb-muted hover:bg-lb-paper transition-colors"
              >
                {t("success.backToHome")}
              </button>
              {customer && (
                <button
                  onClick={() => router.push(`/orders/${completedOrder.id}`)}
                  className="flex-1 px-6 py-3 rounded-xs font-semibold text-white transition-colors"
                  style={{
                    background: "#E8453C",
                  }}
                >
                  {t("success.trackOrder")}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative">
      <div className="relative mx-auto pt-4 lg:pt-8 px-4 lg:px-0">
        <CheckoutStepper currentStep="payment" />

        <div className="border-t border-lb-line"></div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8 lg:pr-6">
          {/* Left Column - Payment Details */}
          <div className="lg:col-span-2 lg:border-r border-lb-line pt-4 lg:pt-8 lg:px-10">
            {/* Guest Email Section */}
            {!customer && (
              <div className="mb-6 lg:mb-8">
                <h2 className="text-lg lg:text-xl font-bold text-lb-navy mb-3 lg:mb-4">{t("contactInfo")}</h2>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-lb-muted mb-1">{t("emailAddress")}</label>
                    <input
                      type="email"
                      placeholder={t("emailPlaceholder")}
                      className="w-full px-4 py-3 rounded-xs border border-lb-line focus:ring-2 focus:ring-lb-cold focus:border-lb-cold"
                      value={guestEmail}
                      onChange={(e) => setGuestEmail(e.target.value)}
                      required
                    />
                    <p className="text-xs text-lb-muted mt-1">{t("emailHint")}</p>
                  </div>
                </div>
              </div>
            )}

            {/* Payment Method Selection */}
            <div className="mb-6 lg:mb-8">
              <div className="flex items-center justify-between mb-3 lg:mb-4">
                <h2 className="text-lg lg:text-xl font-bold text-lb-navy">{t("paymentMethod")}</h2>
                {customer && (
                  <button
                    onClick={() => setAddCardDialogOpen(true)}
                    className="text-sm text-lb-cold hover:text-lb-cold font-medium flex items-center gap-1"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                    {t("addNewCard")}
                  </button>
                )}
              </div>

              {/* Payment Error */}
              {paymentError && (
                <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-xs text-red-700 text-sm">
                  {paymentError}
                </div>
              )}

              {/* Guest Checkout - Show instruction */}
              {!customer ? (
                <div className="text-sm text-lb-muted mb-2">
                  {stripeClientSecret 
                    ? t("guestEnterCard")
                    : t("guestFillBilling")
                  }
                </div>
              ) : loadingCards ? (
                <div className="flex items-center justify-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-lb-cold"></div>
                </div>
              ) : savedCards.length > 0 ? (
                <div className="space-y-3">
                  {/* Saved Cards */}
                  {savedCards.map((card) => (
                    <div
                      key={card.id}
                      className={`border rounded-xs p-4 lg:p-5 cursor-pointer transition-colors ${
                        selectedPaymentMethod === "saved" && selectedCard === card.id
                          ? "border-lb-cold bg-lb-paper"
                          : "border-lb-line hover:border-lb-line"
                      }`}
                      onClick={() => {
                        setSelectedPaymentMethod("saved");
                        setSelectedCard(card.id);
                      }}
                    >
                      <div className="flex items-center gap-3">
                        <input
                          type="radio"
                          checked={selectedPaymentMethod === "saved" && selectedCard === card.id}
                          onChange={() => {
                            setSelectedPaymentMethod("saved");
                            setSelectedCard(card.id);
                          }}
                          className="w-4 h-4"
                        />
                        <div className="flex items-center gap-3 flex-1">
                          {/* Card Brand Icon */}
                          <div className={`w-12 h-8 rounded flex items-center justify-center text-white text-xs font-bold ${
                            card.card?.brand === 'visa' ? 'bg-lb-panel' :
                            card.card?.brand === 'mastercard' ? 'bg-lb-navy' :
                            card.card?.brand === 'amex' ? 'bg-blue-400' :
                            'bg-gray-600'
                          }`}>
                            {card.card?.brand === 'visa' ? 'VISA' :
                             card.card?.brand === 'mastercard' ? (
                               <div className="flex -space-x-2">
                                 <div className="w-4 h-4 rounded-full bg-red-500" />
                                 <div className="w-4 h-4 rounded-full bg-orange-400" />
                               </div>
                             ) :
                             getCardBrandName(card.card?.brand || '')}
                          </div>
                          <div className="flex-1">
                            <div className="font-medium text-lb-navy text-sm lg:text-base">
                              {card.card?.brand ? getCardBrandName(card.card.brand) : t("cardFallback")} •••• {card.card?.last4}
                            </div>
                            <div className="text-lb-muted text-xs lg:text-sm">
                              {t("expires", { month: String(card.card?.exp_month).padStart(2, '0'), year: String(card.card?.exp_year).slice(-2) })}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}

                  {/* Option to use a new card */}
                  <div
                    className={`border rounded-xs p-4 lg:p-5 cursor-pointer transition-colors ${
                      selectedPaymentMethod === "new"
                        ? "border-lb-cold bg-lb-paper"
                        : "border-lb-line hover:border-lb-line"
                    }`}
                    onClick={() => setSelectedPaymentMethod("new")}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        checked={selectedPaymentMethod === "new"}
                        onChange={() => setSelectedPaymentMethod("new")}
                        className="w-4 h-4"
                      />
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-8 rounded border-2 border-dashed border-lb-line flex items-center justify-center">
                          <svg className="w-5 h-5 text-lb-steel" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                          </svg>
                        </div>
                        <span className="font-medium text-lb-muted">{t("useDifferentCard")}</span>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="border border-dashed border-lb-line rounded-xs p-8 text-center">
                  <svg className="w-12 h-12 mx-auto mb-3 text-lb-steel" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                  </svg>
                  <p className="text-lb-muted mb-4">{t("noSavedMethods")}</p>
                  <button
                    onClick={() => setAddCardDialogOpen(true)}
                    className="px-4 py-2 bg-lb-panel text-white rounded-xs text-sm font-medium hover:bg-lb-navy-deep"
                  >
                    {t("addACard")}
                  </button>
                </div>
              )}
            </div>

            {/* New Card Form - Only show if "new" is selected AND (logged in OR stripe initialized for guest) */}
            {selectedPaymentMethod === "new" && (customer || stripeClientSecret || initializingStripe) && (
              <div className="mb-6 lg:mb-8">
                <h2 className="text-lg lg:text-xl font-bold text-lb-navy mb-3 lg:mb-4">{t("cardDetails")}</h2>
                
                {stripeClientSecret ? (
                  <Elements
                    stripe={stripePromise}
                    options={{
                      clientSecret: stripeClientSecret,
                      appearance: {
                        theme: 'stripe',
                        variables: {
                          colorPrimary: '#1D5EA8',
                        },
                      },
                    }}
                  >
                    <StripePaymentForm
                      onSuccess={async (orderId, displayId) => {
                        // IMPORTANT: Clear cart completely to prevent "Could not delete all payment sessions" error
                        // This clears localStorage, Zustand store, and React Query cache
                        clearCartAfterOrder();
                        
                        // Calculate adjusted total with membership promo discount
                        const membershipPromoDiscount = cart?.metadata?.applied_membership_promo_discount
                          ? Number(cart.metadata.applied_membership_promo_discount)
                          : 0;
                        const adjustedTotal = Math.max(0, (cart?.total || 0) - membershipPromoDiscount);
                        
                        // Show success page for both guest and logged-in users
                        setCompletedOrder({
                          id: orderId,
                          display_id: displayId || 0,
                          email: customer?.email || guestEmail,
                          items: cart?.items.map(item => ({
                            title: item.title || (item as any).product_title || t("productFallback"),
                            thumbnail: item.thumbnail || null,
                            quantity: item.quantity,
                            total: item.total,
                          })) || [],
                          total: adjustedTotal,
                          currency_code: (cart as any)?.region?.currency_code || 'myr',
                          shipping_address: cart?.shipping_address ? {
                            city: cart.shipping_address.city || '',
                            province: cart.shipping_address.province || '',
                            country_code: cart.shipping_address.country_code || 'my',
                          } : null,
                          metadata: cart?.metadata || null,
                        });
                      }}
                      onError={(error) => setPaymentError(error)}
                      isProcessing={isProcessingPayment}
                      setIsProcessing={setIsProcessingPayment}
                      saveCard={saveCard}
                    />
                  </Elements>
                ) : initializingStripe ? (
                  <div className="flex items-center justify-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-lb-cold"></div>
                    <span className="ml-3 text-lb-muted">{t("initializingPayment")}</span>
                  </div>
                ) : paymentError ? (
                  <div className="space-y-3">
                    <div className="text-red-600 bg-red-50 p-4 rounded-xs">
                      {paymentError}
                    </div>
                    <button
                      onClick={() => {
                        setPaymentError(null);
                        setStripeClientSecret(null);
                        initializeNewCardPayment(guestEmail);
                      }}
                      className="px-4 py-2 bg-lb-panel text-white rounded-xs text-sm font-medium hover:bg-lb-navy-deep"
                    >
                      {t("tryAgain")}
                    </button>
                  </div>
                ) : customer ? (
                  // For logged in users, show loading while initializing
                  <div className="flex items-center justify-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-lb-cold"></div>
                    <span className="ml-3 text-lb-muted">{t("initializingPayment")}</span>
                  </div>
                ) : null}

                <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3 lg:gap-0 mt-4">
                  {customer && (
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        id="saveCard"
                        checked={saveCard}
                        onChange={(e) => setSaveCard(e.target.checked)}
                        className="w-4 h-4 rounded border-lb-line"
                      />
                      <Label htmlFor="saveCard" className="text-xs lg:text-sm text-lb-muted cursor-pointer">
                        {t("saveForFuture")}
                      </Label>
                    </div>
                  )}
                  <div className="flex items-center gap-2 text-lb-muted text-xs lg:text-sm">
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
                    </svg>
                    <span>{t("securePayment")}</span>
                  </div>
                </div>
              </div>
            )}

            {/* Billing Address */}
            <div className="mb-6 lg:mb-8">
              <div className="flex items-center justify-between mb-3 lg:mb-4">
                <h2 className="text-lg lg:text-xl font-bold text-lb-navy">{t("billingAddress")}</h2>
                {customer && <AddAddressDialog />}
              </div>

              {customer ? (
                addresses.length > 0 ? (
                  <div className="space-y-3">
                    {addresses.map((address, index) => (
                      <div
                        key={address.id || index}
                        className={`border rounded-xs p-4 lg:p-6 cursor-pointer transition-colors ${
                          selectedBillingAddress === (address.id || `address${index}`)
                            ? "border-lb-cold bg-lb-paper"
                            : "border-lb-line hover:border-lb-line"
                        }`}
                        onClick={() => setSelectedBillingAddress(address.id || `address${index}`)}
                      >
                        <div className="flex items-start gap-3">
                          <input
                            type="radio"
                            checked={selectedBillingAddress === (address.id || `address${index}`)}
                            onChange={() => setSelectedBillingAddress(address.id || `address${index}`)}
                            className="mt-1"
                          />
                          <div className="flex-1">
                            <div className="font-bold text-lb-navy mb-2 text-sm lg:text-base">
                              {address.first_name} {address.last_name}
                            </div>
                            <div className="text-lb-muted text-xs lg:text-sm">
                              {address.address_1}
                              {address.address_2 && `, ${address.address_2}`}
                              , {address.city}, {address.postal_code}, {address.country_code?.toUpperCase()}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="border border-dashed border-lb-line rounded-xs p-8 text-center">
                    <p className="text-lb-muted mb-4">{t("noBillingAddresses")}</p>
                    <AddAddressDialog />
                  </div>
                )
              ) : (
                /* Guest Billing Address Form */
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-lb-muted mb-1">{tCheckout("guestForm.firstName")}</label>
                      <input
                        type="text"
                        className="w-full px-4 py-3 rounded-xs border border-lb-line focus:ring-2 focus:ring-lb-cold focus:border-lb-cold"
                        value={guestBillingAddress.first_name}
                        onChange={(e) => setGuestBillingAddress({ ...guestBillingAddress, first_name: e.target.value })}
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-lb-muted mb-1">{tCheckout("guestForm.lastName")}</label>
                      <input
                        type="text"
                        className="w-full px-4 py-3 rounded-xs border border-lb-line focus:ring-2 focus:ring-lb-cold focus:border-lb-cold"
                        value={guestBillingAddress.last_name}
                        onChange={(e) => setGuestBillingAddress({ ...guestBillingAddress, last_name: e.target.value })}
                        required
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-lb-muted mb-1">{tCheckout("guestForm.address1")}</label>
                    <input
                      type="text"
                      className="w-full px-4 py-3 rounded-xs border border-lb-line focus:ring-2 focus:ring-lb-cold focus:border-lb-cold"
                      value={guestBillingAddress.address_1}
                      onChange={(e) => setGuestBillingAddress({ ...guestBillingAddress, address_1: e.target.value })}
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-lb-muted mb-1">{tCheckout("guestForm.address2")}</label>
                    <input
                      type="text"
                      className="w-full px-4 py-3 rounded-xs border border-lb-line focus:ring-2 focus:ring-lb-cold focus:border-lb-cold"
                      value={guestBillingAddress.address_2}
                      onChange={(e) => setGuestBillingAddress({ ...guestBillingAddress, address_2: e.target.value })}
                    />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-lb-muted mb-1">{tCheckout("guestForm.city")}</label>
                      <input
                        type="text"
                        className="w-full px-4 py-3 rounded-xs border border-lb-line focus:ring-2 focus:ring-lb-cold focus:border-lb-cold"
                        value={guestBillingAddress.city}
                        onChange={(e) => setGuestBillingAddress({ ...guestBillingAddress, city: e.target.value })}
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-lb-muted mb-1">{tCheckout("guestForm.province")}</label>
                      <input
                        type="text"
                        className="w-full px-4 py-3 rounded-xs border border-lb-line focus:ring-2 focus:ring-lb-cold focus:border-lb-cold"
                        value={guestBillingAddress.province}
                        onChange={(e) => setGuestBillingAddress({ ...guestBillingAddress, province: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-lb-muted mb-1">{tCheckout("guestForm.postalCode")}</label>
                      <input
                        type="text"
                        className="w-full px-4 py-3 rounded-xs border border-lb-line focus:ring-2 focus:ring-lb-cold focus:border-lb-cold"
                        value={guestBillingAddress.postal_code}
                        onChange={(e) => setGuestBillingAddress({ ...guestBillingAddress, postal_code: e.target.value })}
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-lb-muted mb-1">{tCheckout("guestForm.country")}</label>
                      <select
                        className="w-full px-4 py-3 rounded-xs border border-lb-line focus:ring-2 focus:ring-lb-cold focus:border-lb-cold bg-white"
                        value={guestBillingAddress.country_code}
                        onChange={(e) => setGuestBillingAddress({ ...guestBillingAddress, country_code: e.target.value })}
                        required
                      >
                        <option value="my">{tCheckout("guestForm.malaysia")}</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-lb-muted mb-1">{tCheckout("guestForm.phone")}</label>
                    <input
                      type="text"
                      className="w-full px-4 py-3 rounded-xs border border-lb-line focus:ring-2 focus:ring-lb-cold focus:border-lb-cold"
                      value={guestBillingAddress.phone}
                      onChange={(e) => setGuestBillingAddress({ ...guestBillingAddress, phone: e.target.value })}
                    />
                  </div>
                  {guestAddressError && <div className="text-red-600 text-sm">{guestAddressError}</div>}
                  
                  {/* Initialize Payment Button for Guest */}
                  {!stripeClientSecret && !initializingStripe && (
                    <button
                      type="button"
                      onClick={() => {
                        if (!guestEmail) {
                          setGuestAddressError(t("errors.emailRequired"));
                          return;
                        }
                        if (!guestBillingAddress.first_name || !guestBillingAddress.last_name || !guestBillingAddress.address_1 || !guestBillingAddress.city || !guestBillingAddress.postal_code) {
                          setGuestAddressError(t("errors.billingRequired"));
                          return;
                        }
                        setGuestAddressError("");
                        initializeNewCardPayment(guestEmail);
                      }}
                      className="w-full py-3 px-4 rounded-xs bg-lb-panel text-white font-bold hover:bg-lb-navy-deep transition-colors"
                    >
                      {t("continueToPayment")}
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Order Items Preview */}
            <div className="mb-6 lg:mb-8">
              <h2 className="text-lg lg:text-xl font-bold text-lb-navy mb-3 lg:mb-4">
                {t("orderItemsTitle", { count: cartItems.length })}
              </h2>
              <div className="space-y-3">
                {cartItems.map((item) => (
                  <div key={item.id} className="flex items-center gap-4 p-3 bg-lb-paper rounded-xs">
                    <div className="w-14 h-14 bg-white rounded-xs flex items-center justify-center overflow-hidden">
                      {item.variant?.product?.thumbnail ? (
                        <Image
                          src={item.variant.product.thumbnail}
                          alt={item.title}
                          width={56}
                          height={56}
                          className="object-contain"
                        />
                      ) : (
                        <div className="text-lb-steel text-xs">{tHome("noImage")}</div>
                      )}
                    </div>
                    <div className="flex-1">
                      <h3 className="font-medium text-lb-navy text-sm">{item.title}</h3>
                      <p className="text-lb-muted text-xs">{tCheckout("qty", { quantity: item.quantity })}</p>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-lb-navy text-sm">
                        RM{(item.unit_price / 100).toFixed(2)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column - Order Summary & Promo */}
          <div className="lg:col-span-1 pt-4 lg:pt-8 space-y-6">
            <OrderSummary
              subtotal={subtotal}
              savings={discountTotal}
              shippingCost={shippingCost}
              estimatedTotal={total}
              itemCount={cartItems.length}
              onProceedToPayment={selectedPaymentMethod === "saved" ? handlePayment : undefined}
              isProcessing={isProcessingPayment || processing}
              buttonText={selectedPaymentMethod === "saved" ? t("payAmount", { amount: total.toFixed(2) }) : undefined}
              hideButton={selectedPaymentMethod === "new"}
            />

            {/* Promo Code - Members Only */}
            {customer && (
              <div className="bg-white border border-lb-line rounded-xs p-6">
                <h3 className="font-bold text-lb-navy text-lg mb-2">{t("promo.title")}</h3>
                <p className="text-sm text-lb-muted mb-4">
                  {t("promo.description")}
                </p>
                
                <div className="flex gap-2">
                  <div className="flex-1 relative">
                    <svg
                      className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-lb-steel"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z"
                      />
                    </svg>
                    <Input
                      placeholder={t("promo.placeholder")}
                      value={promoCode}
                      onChange={(e) => setPromoCode(e.target.value)}
                      className="h-12 pl-10 pr-3 py-2"
                    />
                  </div>
                  <button
                    onClick={handleApplyPromo}
                    disabled={applyingPromo || !!appliedCouponCode}
                    className="px-6 py-3 rounded-xs font-semibold text-white disabled:opacity-50"
                    style={{
                      background: "#E8453C",
                    }}
                  >
                    {applyingPromo ? t("promo.applying") : t("promo.apply")}
                  </button>
                </div>
                {appliedCouponCode && (
                  <div className="mt-3 flex items-center justify-between text-sm bg-green-50 text-green-700 rounded-xs px-3 py-2">
                    <span>
                      {t.rich("promo.applied", {
                        code: appliedCouponCode,
                        codeTag: (chunks) => <strong>{chunks}</strong>,
                      })}
                    </span>
                    <button
                      type="button"
                      onClick={handleRemovePromo}
                      disabled={applyingPromo}
                      className="text-red-600 hover:underline disabled:opacity-50"
                    >
                      {t("promo.remove")}
                    </button>
                  </div>
                )}
                {promoStatus && (
                  <p className={`mt-2 text-sm ${promoStatus.type === "error" ? "text-red-600" : "text-green-600"}`}>
                    {promoStatus.message}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Add Card Dialog */}
      <AddCardDialog
        open={addCardDialogOpen}
        onOpenChange={setAddCardDialogOpen}
        onSuccess={async () => {
          // Refresh saved cards via React Query
          await refetchCards();
        }}
      />
    </div>
  );
}
