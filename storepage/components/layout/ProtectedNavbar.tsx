"use client";

// Header for the store pages (products, product, cart, checkout, account...).
// Same look as the homepage header (components/home/redesign/HomeHeader.tsx).
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  ChevronDown,
  CreditCard,
  Heart,
  LifeBuoy,
  LogOut,
  MapPin,
  Menu,
  Package,
  Search,
  ShoppingCart,
  User,
  X,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { useCategoriesQuery, useOrdersQuery } from "@/lib/queries";
import { useAuthContext } from "@/lib/AuthContext";
import { useCartContext } from "@/lib/CartContext";
import { useWishlist } from "@/lib/WishlistContext";
import { COMPANY } from "@/lib/data/company";
import { categoryImage } from "@/lib/useProductRange";
import LanguageSwitcher from "@/components/layout/LanguageSwitcher";
import PhotoFrame from "@/components/home/redesign/PhotoFrame";

const CONTAINER = "mx-auto w-full max-w-[1360px] px-4 sm:px-6 lg:px-8";

// Store menu. Offers / about / contact live on the homepage, so those link to its sections.
const NAV_LINKS = [
  { key: "allProducts", href: "/products" },
  { key: "flashSale", href: "/#flash-sale" },
  { key: "aboutUs", href: "/#about" },
  { key: "contactUs", href: "/#contact" },
] as const;

const navLinkClass =
  "py-1 text-[15px] text-lb-muted border-b border-transparent hover:text-lb-navy hover:border-lb-red transition-colors whitespace-nowrap cursor-pointer";
const chipClass =
  "relative w-9 h-9 border border-lb-line bg-white flex items-center justify-center text-lb-navy hover:border-lb-navy transition-colors";

export default function ProtectedNavbar() {
  const t = useTranslations("Navbar");
  const th = useTranslations("HomeRedesign.header");
  const tp = useTranslations("HomeRedesign.products");
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [isCategoriesOpen, setIsCategoriesOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [showLogoutDialog, setShowLogoutDialog] = useState(false);

  const { customer, loading: authLoading, logout } = useAuthContext();
  const { cartCount } = useCartContext();
  const { wishlistCount } = useWishlist();
  const { data: orders } = useOrdersQuery();
  const { data: categoriesData, isLoading: categoriesLoading } = useCategoriesQuery();
  const categories = categoriesData || [];

  const isLoggedIn = !!customer;
  const ordersCount = orders?.length || 0;
  const userName = customer?.first_name || t("user");
  const userFullName = customer
    ? [customer.first_name, customer.last_name].filter(Boolean).join(" ") || t("user")
    : t("guest");
  const userEmail = customer?.email || "";
  const userInitials = customer
    ? `${customer.first_name?.charAt(0) || ""}${customer.last_name?.charAt(0) || ""}`.toUpperCase() ||
      "U"
    : "U";
  const profileImage =
    (customer?.metadata as { profile_image?: string } | undefined)?.profile_image || null;

  // Keep the typed text in the input; only navigate when the user submits (Enter / search icon)
  const submitSearch = () => {
    const q = searchQuery.trim();
    router.push(q ? `/search/results?q=${encodeURIComponent(q)}` : "/search");
  };

  const avatar = (size: "sm" | "lg") => {
    const box = size === "sm" ? "w-7 h-7" : "w-11 h-11";
    return profileImage ? (
      <Image
        src={profileImage}
        alt={userFullName}
        width={44}
        height={44}
        className={`${box} rounded-full object-cover`}
      />
    ) : (
      <span
        className={`${box} rounded-full bg-lb-panel text-white flex items-center justify-center font-bold ${
          size === "sm" ? "text-[11px]" : "text-sm"
        }`}
      >
        {userInitials}
      </span>
    );
  };

  return (
    <>
      <header className="sticky top-0 z-50 bg-lb-paper/95 backdrop-blur border-b border-lb-line">
        <div className={`${CONTAINER} flex items-center gap-4 h-16 lg:h-20`}>
          {/* Mobile menu toggle */}
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen(true)}
            aria-label={t("menu")}
            className="xl:hidden w-9 h-9 -ml-2 flex items-center justify-center text-lb-navy cursor-pointer"
          >
            <Menu className="w-5 h-5" />
          </button>

          {/* Brand */}
          <Link href="/" className="flex items-center gap-3 shrink-0">
            <Image
              src="/lb-logo.png"
              alt={t("logoAlt")}
              width={72}
              height={48}
              priority
              className="h-9 lg:h-11 w-auto"
            />
            <span className="hidden sm:flex flex-col leading-tight">
              <span className="text-sm lg:text-base font-bold text-lb-navy">{COMPANY.brandName}</span>
              <span className="text-[11px] lg:text-xs text-lb-steel tracking-wide">
                {th("brandSubtitle")}
              </span>
            </span>
          </Link>

          {/* Search */}
          <div className="hidden 2xl:block flex-1 max-w-xs">
            <div className="relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    submitSearch();
                  }
                }}
                placeholder={t("searchPlaceholder")}
                className="w-full h-10 pl-3.5 pr-10 rounded-xs bg-white border border-lb-line text-sm text-lb-navy placeholder:text-lb-steel focus:border-lb-cold outline-none transition-colors"
              />
              <button
                type="button"
                onClick={submitSearch}
                aria-label={t("searchPlaceholder")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-lb-steel hover:text-lb-navy cursor-pointer"
              >
                <Search className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Desktop navigation */}
          <nav className="hidden xl:flex items-center gap-7 ml-auto">
            <Link href={NAV_LINKS[0].href} className={navLinkClass}>
              {t(NAV_LINKS[0].key)}
            </Link>
            <button
              type="button"
              onClick={() => setIsCategoriesOpen((open) => !open)}
              aria-expanded={isCategoriesOpen}
              className={`${navLinkClass} flex items-center gap-1`}
            >
              {t("categories")}
              <ChevronDown
                className={`w-4 h-4 transition-transform ${isCategoriesOpen ? "rotate-180" : ""}`}
              />
            </button>
            {NAV_LINKS.slice(1).map((link) => (
              <Link key={link.key} href={link.href} className={navLinkClass}>
                {t(link.key)}
              </Link>
            ))}
          </nav>

          {/* Actions */}
          <div className="flex items-center gap-2 ml-auto xl:ml-4">
            <button
              type="button"
              onClick={() => router.push("/search")}
              aria-label={t("searchPlaceholder")}
              className={`2xl:hidden ${chipClass} cursor-pointer`}
            >
              <Search className="w-4 h-4" />
            </button>

            <LanguageSwitcher variant="toggle" />

            <Link href="/wishlist" aria-label={t("wishlist")} className={`hidden sm:flex ${chipClass}`}>
              <Heart className="w-4 h-4" />
              {wishlistCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-4.5 h-4.5 px-1 bg-lb-red text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                  {wishlistCount}
                </span>
              )}
            </Link>

            <Link href="/cart" aria-label={t("cart")} className={chipClass}>
              <ShoppingCart className="w-4 h-4" />
              {cartCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-4.5 h-4.5 px-1 bg-lb-red text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </Link>

            {isLoggedIn ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="h-9 pl-1 pr-2.5 border border-lb-line bg-white flex items-center gap-2 text-sm text-lb-navy hover:border-lb-navy transition-colors outline-none cursor-pointer"
                  >
                    {avatar("sm")}
                    <span className="hidden md:inline max-w-28 truncate">{userName}</span>
                    <ChevronDown className="hidden md:block w-3.5 h-3.5 text-lb-muted" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-64 p-0 rounded-xs border-lb-line">
                  <div className="px-4 py-3 border-b border-lb-line flex items-center gap-3">
                    {avatar("lg")}
                    <div className="flex flex-col min-w-0">
                      <span className="text-sm font-bold text-lb-navy truncate">{userFullName}</span>
                      <span className="text-xs text-lb-muted truncate">{userEmail}</span>
                    </div>
                  </div>
                  <div className="py-1 text-lb-navy">
                    <DropdownMenuItem onClick={() => router.push("/profile")}>
                      <User className="w-4 h-4 mr-2" />
                      {t("myAccount")}
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => router.push("/orders")}>
                      <Package className="w-4 h-4 mr-2" />
                      <span className="flex-1">{t("myOrders")}</span>
                      <span className="ml-2 min-w-5 h-5 px-1.5 rounded-full bg-lb-panel text-white text-[11px] font-bold flex items-center justify-center">
                        {ordersCount}
                      </span>
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => router.push("/payment-method")}>
                      <CreditCard className="w-4 h-4 mr-2" />
                      {t("paymentMethod")}
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => router.push("/my-address")}>
                      <MapPin className="w-4 h-4 mr-2" />
                      {t("myAddress")}
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => router.push("/help-support")}>
                      <LifeBuoy className="w-4 h-4 mr-2" />
                      {t("helpSupport")}
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      className="text-lb-red focus:text-lb-red"
                      onClick={() => setShowLogoutDialog(true)}
                    >
                      <LogOut className="w-4 h-4 mr-2" />
                      {t("logout")}
                    </DropdownMenuItem>
                  </div>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : authLoading ? (
              <div className="w-9 h-9 bg-lb-line/60 animate-pulse" />
            ) : (
              <Link
                href="/login"
                aria-label={t("login")}
                className="h-9 px-2.5 sm:px-3 border border-lb-line bg-white flex items-center gap-2 text-sm text-lb-navy hover:border-lb-navy transition-colors"
              >
                <User className="w-4 h-4" />
                <span className="hidden sm:inline">{t("login")}</span>
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Mobile menu (slides in from the left) */}
      {isMobileMenuOpen && (
        <div
          className="xl:hidden fixed inset-0 bg-lb-navy/40 z-60"
          onClick={() => setIsMobileMenuOpen(false)}
        >
          <div
            className="absolute left-0 top-0 bottom-0 w-72 max-w-[85vw] bg-lb-paper shadow-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-16 px-4 border-b border-lb-line flex items-center justify-between">
              <span className="font-bold text-lb-navy">{t("menu")}</span>
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(false)}
                aria-label={t("closeMenu")}
                className="w-9 h-9 flex items-center justify-center text-lb-navy cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="px-4 py-2">
              {NAV_LINKS.map((link) => (
                <Link
                  key={link.key}
                  href={link.href}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="block py-3 border-b border-lb-line text-base text-lb-navy"
                >
                  {t(link.key)}
                </Link>
              ))}
              <button
                type="button"
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  setIsCategoriesOpen(true);
                }}
                className="w-full text-left py-3 border-b border-lb-line text-base text-lb-navy cursor-pointer"
              >
                {t("categories")}
              </button>
              <Link
                href="/wishlist"
                onClick={() => setIsMobileMenuOpen(false)}
                className="block py-3 text-base text-lb-navy"
              >
                {t("wishlist")}
              </Link>
            </nav>
          </div>
        </div>
      )}

      {/* Categories panel */}
      {isCategoriesOpen && (
        <>
          <div
            className="fixed inset-0 bg-lb-navy/20 backdrop-blur-sm z-40"
            onClick={() => setIsCategoriesOpen(false)}
          />
          <div className="fixed left-0 right-0 top-16 lg:top-20 z-40 flex justify-center px-4 lg:px-6 pt-3">
            <div className="w-full max-w-5xl max-h-[70vh] overflow-y-auto rounded-xs border border-lb-line bg-white shadow-xl p-5 lg:p-8">
              <div className="flex items-center justify-between pb-4 mb-5 border-b-2 border-lb-navy">
                <h2 className="text-xl lg:text-2xl font-black text-lb-navy">{t("categories")}</h2>
                <button
                  type="button"
                  onClick={() => setIsCategoriesOpen(false)}
                  aria-label={t("closeMenu")}
                  className="w-9 h-9 flex items-center justify-center text-lb-navy cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              {categoriesLoading ? (
                <p className="text-sm text-lb-muted">{t("loadingCategories")}</p>
              ) : categories.length === 0 ? (
                <p className="text-sm text-lb-muted">{t("noCategories")}</p>
              ) : (
                <ul className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-6 gap-y-4">
                  {categories.map((category) => (
                    <li key={category.id}>
                      <Link
                        href={`/products?category=${encodeURIComponent(category.handle)}`}
                        onClick={() => setIsCategoriesOpen(false)}
                        className="flex items-center gap-3 py-2 border-b border-lb-line group"
                      >
                        <PhotoFrame
                          src={categoryImage(category)}
                          alt={category.name}
                          placeholder={tp("photoPlaceholder")}
                          className="w-14 h-14 shrink-0"
                        />
                        <span className="text-[15px] font-bold text-lb-navy group-hover:text-lb-cold">
                          {category.name}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
              <Link
                href="/products"
                onClick={() => setIsCategoriesOpen(false)}
                className="inline-block mt-6 px-4 py-2 rounded-xs border border-lb-panel-line text-sm font-medium text-lb-panel-line hover:bg-lb-panel-line hover:text-white transition-colors"
              >
                {t("allProducts")} →
              </Link>
            </div>
          </div>
        </>
      )}

      {/* Logout confirmation */}
      <Dialog open={showLogoutDialog} onOpenChange={setShowLogoutDialog}>
        <DialogContent className="sm:max-w-md p-0 overflow-hidden rounded-xs">
          <div className="flex flex-col items-center p-6 pt-8">
            <Image
              src="/illustration-logout.png"
              alt=""
              width={180}
              height={180}
              className="mx-auto mb-6"
            />
            <DialogHeader className="text-center">
              <DialogTitle className="text-xl font-bold text-lb-navy mb-2">
                {t("logoutDialog.title")}
              </DialogTitle>
              <DialogDescription className="text-lb-muted text-sm">
                {t("logoutDialog.description")}
              </DialogDescription>
            </DialogHeader>
            <div className="w-full mt-6 space-y-2">
              <button
                type="button"
                onClick={async () => {
                  setShowLogoutDialog(false);
                  await logout();
                  router.push("/");
                }}
                className="w-full h-12 rounded-xs bg-lb-red hover:bg-lb-red-dark text-white font-medium transition-colors cursor-pointer"
              >
                {t("logoutDialog.confirm")}
              </button>
              <button
                type="button"
                onClick={() => setShowLogoutDialog(false)}
                className="w-full h-12 text-lb-muted font-medium hover:text-lb-navy transition-colors cursor-pointer"
              >
                {t("logoutDialog.cancel")}
              </button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
