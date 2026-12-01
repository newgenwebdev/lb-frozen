"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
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
import { Badge } from "@/components/ui/badge";
import { useCategoriesQuery, useOrdersQuery } from "@/lib/queries";
import { useAuthContext } from "@/lib/AuthContext";
import { useCartContext } from "@/lib/CartContext";
import { useWishlist } from "@/lib/WishlistContext";
import LanguageSwitcher from "@/components/layout/LanguageSwitcher";

export default function ProtectedNavbar() {
  const t = useTranslations("Navbar");
  const router = useRouter();
  const pathname = usePathname();
  const [searchQuery, setSearchQuery] = useState("");
  const [isCategoriesOpen, setIsCategoriesOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [showLogoutDialog, setShowLogoutDialog] = useState(false);

  const { customer, loading: authLoading, logout } = useAuthContext();
  const { cartCount } = useCartContext();
  const { wishlistCount } = useWishlist();
  const { data: orders } = useOrdersQuery();

  const isLoggedIn = !!customer;
  // Calculate dynamic counts
  const ordersCount = orders?.length || 0;

  // Get user info from customer data
  const userName = customer?.first_name || t("user");
  const userFullName = customer
    ? [customer.first_name, customer.last_name].filter(Boolean).join(" ") ||
      t("user")
    : t("guest");
  const userEmail = customer?.email || "";
  const userInitials = customer
    ? `${customer.first_name?.charAt(0) || ""}${
        customer.last_name?.charAt(0) || ""
      }`.toUpperCase() || "U"
    : "U";
  const profileImage = (customer?.metadata as any)?.profile_image || null;


  const { data: categoriesData, isLoading: categoriesLoading } =
    useCategoriesQuery();
  const categories = categoriesData || [];

  const seafoodTrends = [
    { name: t("trends.salmon"), image: "/salmon&fish.png" },
    { name: t("trends.tuna"), image: "/fish-fillets.png" },
    { name: t("trends.barramundi"), image: "/whole-fish.png" },
    { name: t("trends.cod"), image: "/fish.png" },
    { name: t("trends.snapper"), image: "/shellfish-scallops.png" },
  ];

  // Keep the typed text in the navbar input; only navigate when the user
  // submits (Enter / search icon). Navigating on focus/keystroke used to
  // unmount the input and drop what was typed.
  const submitSearch = () => {
    const q = searchQuery.trim();
    router.push(q ? `/search/results?q=${encodeURIComponent(q)}` : "/search");
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
  };

  const isLandingPage = pathname === "/";

  return (
    <>
      {/* Top Bar / Breadcrumbs */}
      {/* <div className="bg-white border-b border-gray-200 px-4 lg:px-6 relative py-2 z-50">
        <div className="flex items-center justify-between text-xs lg:text-sm">
          <div className="flex items-center gap-3 lg:gap-6 text-gray-600">
            <>
              <a
                href="#"
                className="hover:text-gray-900 underline hidden lg:inline"
              >
                Free shipping
              </a>
              <span className="hidden lg:inline">•</span>
              <a
                href="#"
                className="hover:text-gray-900 underline hidden lg:inline"
              >
                Free returns
              </a>
              <span className="lg:hidden">Free shipping & returns</span>
            </>
          </div>
          <div className="flex items-center gap-2">
            <svg
              className="w-3 h-3 lg:w-4 lg:h-4"
              fill="currentColor"
              viewBox="0 0 20 20"
            >
              <path
                fillRule="evenodd"
                d="M10 18a8 8 0 100-16 8 8 0 000 16zM4.332 8.027a6.012 6.012 0 011.912-2.706C6.512 5.73 6.974 6 7.5 6A1.5 1.5 0 019 7.5V8a2 2 0 004 0 2 2 0 011.523-1.943A5.977 5.977 0 0116 10c0 .34-.028.675-.083 1H15a2 2 0 00-2 2v2.197A5.973 5.973 0 0110 16v-2a2 2 0 00-2-2 2 2 0 01-2-2 2 2 0 00-1.668-1.973z"
                clipRule="evenodd"
              />
            </svg>
            <span className="font-medium">EN</span>
          </div>
        </div>
      </div> */}

      <nav className="bg-white border-b border-gray-200 px-4 lg:px-6 py-3 relative z-50">
        <div className="flex items-center gap-3 xl:gap-5">
          {/* Mobile Menu Button */}
          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="lg:hidden text-gray-600 hover:text-gray-900"
          >
            <svg
              className="w-6 h-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 6h16M4 12h16M4 18h16"
              />
            </svg>
          </button>

          {/* Language Switcher - Mobile (left side, clear of the centered logo) */}
          <div className="lg:hidden">
            <LanguageSwitcher />
          </div>

          {/* Logo - far left on desktop, centered on mobile */}
          <Link
            href="/"
            className="absolute left-1/2 -translate-x-1/2 lg:static lg:translate-x-0 shrink-0"
          >
            <Image
              src="/lb-logo.png"
              alt={t("logoAlt")}
              width={60}
              height={60}
              priority
            />
          </Link>

          {/* Search */}
          <div className="hidden lg:block flex-1 max-w-60 xl:max-w-xs">
            <div className="relative">
              <input
                type="text"
                value={searchQuery}
                onChange={handleSearchChange}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    submitSearch();
                  }
                }}
                placeholder={t("searchPlaceholder")}
                className="w-full pl-4 pr-10 py-2 bg-white border border-gray-200 rounded-full text-sm text-gray-900 placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition"
              />
              <button
                type="button"
                onClick={submitSearch}
                aria-label="Search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                  />
                </svg>
              </button>
            </div>
          </div>

          {/* Desktop Navigation Links */}
          <div className="hidden lg:flex items-center gap-4 xl:gap-6 shrink-0">
            <button
              onClick={() => setIsCategoriesOpen(!isCategoriesOpen)}
              className="flex items-center gap-1.5 text-xs xl:text-sm font-medium text-gray-700 hover:text-gray-900 hover:cursor-pointer whitespace-nowrap"
            >
              {t("categories")}
              <svg
                className={`w-3.5 h-3.5 transition-transform ${
                  isCategoriesOpen ? "rotate-180" : ""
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
            </button>
            <button
              onClick={() => {
                if (pathname === "/") {
                  document
                    .getElementById("flash-sale")
                    ?.scrollIntoView({ behavior: "smooth" });
                } else {
                  router.push("/#flash-sale");
                }
              }}
              className="text-xs xl:text-sm font-medium text-gray-700 hover:text-gray-900 cursor-pointer whitespace-nowrap"
            >
              {t("flashSale")}
            </button>
            <button
              onClick={() => {
                if (pathname === "/") {
                  document
                    .getElementById("trending")
                    ?.scrollIntoView({ behavior: "smooth" });
                } else {
                  router.push("/#trending");
                }
              }}
              className="text-xs xl:text-sm font-medium text-gray-700 hover:text-gray-900 cursor-pointer whitespace-nowrap"
            >
              {t("topSales")}
            </button>
            <Link
              href="/about-us"
              className="text-xs xl:text-sm font-medium text-gray-700 hover:text-gray-900 cursor-pointer whitespace-nowrap"
            >
              {t("aboutUs")}
            </Link>
            <Link
              href="/contact-us"
              className="text-xs xl:text-sm font-medium text-gray-700 hover:text-gray-900 cursor-pointer whitespace-nowrap"
            >
              {t("contactUs")}
            </Link>
          </div>

          {/* Right side - Icons and User */}
          <div className="ml-auto flex items-center gap-3 lg:gap-8">
            {/* Search Icon - Mobile Only */}
            <button
              onClick={() => router.push("/search")}
              className="lg:hidden text-gray-600 hover:text-gray-900 transition-colors"
            >
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
            </button>

            {/* Language Switcher - Desktop */}
            <div className="hidden lg:block">
              <LanguageSwitcher />
            </div>

            {/* Wishlist */}
            <Link
              href="/wishlist"
              className="relative text-gray-600 hover:text-gray-900 transition-colors hidden lg:block"
            >
              <svg
                className="w-6 h-6"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
                />
              </svg>
              {wishlistCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 bg-[#23429B] text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
                  {wishlistCount}
                </span>
              )}
            </Link>

            {/* Cart */}
            <Link
              href="/cart"
              className="relative text-gray-600 hover:text-gray-900 transition-colors"
            >
              <svg
                className="w-5 h-5 lg:w-6 lg:h-6"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"
                />
              </svg>
              {cartCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 bg-[#23429B] text-white text-xs font-bold rounded-full w-4 h-4 lg:w-5 lg:h-5 flex items-center justify-center text-[10px] lg:text-xs">
                  {cartCount}
                </span>
              )}
            </Link>

            {/* User Profile / Login */}
            {isLoggedIn ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="flex items-center gap-1.5 lg:gap-2.5 hover:bg-gray-50 rounded-full pl-0.5 pr-2 lg:pr-3 py-0.5 transition-colors outline-none">
                    {profileImage ? (
                      <Image
                        src={profileImage}
                        alt={userName}
                        width={36}
                        height={36}
                        className="w-7 h-7 lg:w-9 lg:h-9 rounded-full object-cover"
                      />
                    ) : (
                      <div className="w-7 h-7 lg:w-9 lg:h-9 bg-orange-300 rounded-full flex items-center justify-center">
                        <span className="text-white font-semibold text-xs lg:text-sm">
                          {userInitials}
                        </span>
                      </div>
                    )}
                    <span className="text-xs lg:text-sm font-medium text-gray-800 hidden md:inline">
                      {userName}
                    </span>
                    <svg
                      className="w-3 h-3 lg:w-4 lg:h-4 text-gray-500 transition-transform hidden md:block"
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
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-64 p-0">
                  {/* User Header */}
                  <div className="px-4 py-3 border-b">
                    <div className="flex items-center gap-3">
                      {profileImage ? (
                        <Image
                          src={profileImage}
                          alt={userFullName}
                          width={48}
                          height={48}
                          className="w-12 h-12 rounded-full object-cover border-2 border-dashed border-gray-300"
                        />
                      ) : (
                        <div className="w-12 h-12 bg-orange-300 rounded-full flex items-center justify-center border-2 border-dashed border-gray-300">
                          <span className="text-white font-semibold text-lg">
                            {userInitials}
                          </span>
                        </div>
                      )}
                      <div className="flex flex-col">
                        <span className="text-sm font-semibold text-gray-900">
                          {userFullName}
                        </span>
                        <span className="text-xs text-gray-500">
                          {userEmail}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Menu Items */}
                  <div className="py-1">
                    <DropdownMenuItem onClick={() => router.push("/profile")}>
                      <svg
                        className="w-4 h-4 mr-2 shrink-0"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                        />
                      </svg>
                      <span>{t("myAccount")}</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => router.push("/orders")}>
                      <svg
                        className="w-4 h-4 mr-2 shrink-0"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"
                        />
                      </svg>
                      <span className="flex-1">{t("myOrders")}</span>
                      <Badge
                        variant="default"
                        className="bg-[#23429B] hover:bg-[#23429B]/90 text-white ml-2"
                      >
                        {ordersCount}
                      </Badge>
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => router.push("/payment-method")}
                    >
                      <svg
                        className="w-4 h-4 mr-2 shrink-0"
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
                      <span>{t("paymentMethod")}</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => router.push("/my-address")}
                    >
                      <svg
                        className="w-4 h-4 mr-2 shrink-0"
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
                      <span>{t("myAddress")}</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => router.push("/help-support")}
                    >
                      <svg
                        className="w-4 h-4 mr-2 shrink-0"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M18.364 5.636l-3.536 3.536m0 5.656l3.536 3.536M9.172 9.172L5.636 5.636m3.536 9.192l-3.536 3.536M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-5 0a4 4 0 11-8 0 4 4 0 018 0z"
                        />
                      </svg>
                      <span>{t("helpSupport")}</span>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      className="text-red-600 focus:text-red-600"
                      onClick={() => setShowLogoutDialog(true)}
                    >
                      <svg
                        className="w-4 h-4 mr-2"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                        />
                      </svg>
                      {t("logout")}
                    </DropdownMenuItem>
                  </div>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : authLoading ? (
              // Show placeholder while loading auth state
              <div className="w-7 h-7 lg:w-9 lg:h-9 bg-gray-200 rounded-full animate-pulse" />
            ) : (
              <Link
                href="/login"
                className="flex items-center gap-1.5 lg:gap-2.5 text-white rounded-full px-3 lg:px-4 py-1.5 lg:py-2 transition-colors bg-[#C52129] hover:bg-[#A91826]"
              >
                <svg
                  className="w-4 h-4 lg:w-5 lg:h-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                  />
                </svg>
                <span className="text-xs lg:text-sm font-medium">{t("login")}</span>
              </Link>
            )}
          </div>
        </div>
      </nav>

      {/* Mobile Menu */}
      {isMobileMenuOpen && (
        <div
          className="md:hidden fixed inset-0 bg-black/50 z-60"
          onClick={() => setIsMobileMenuOpen(false)}
        >
          <div
            className="absolute left-0 top-0 bottom-0 w-64 bg-white shadow-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 border-b">
              <div className="flex items-center justify-between">
                <h2 className="font-semibold text-gray-900">{t("menu")}</h2>
                <button
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="text-gray-600 hover:text-gray-900"
                >
                  <svg
                    className="w-6 h-6"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              </div>
            </div>
            <div className="p-4 space-y-3">
              <Link
                href="/products"
                onClick={() => setIsMobileMenuOpen(false)}
                className="block px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 rounded-lg"
              >
                {t("allProducts")}
              </Link>
              <button
                onClick={() => {
                  setIsCategoriesOpen(!isCategoriesOpen);
                  setIsMobileMenuOpen(false);
                }}
                className="w-full text-left px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 rounded-lg"
              >
                {t("categories")}
              </button>
              <button
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  if (pathname === "/") {
                    document
                      .getElementById("flash-sale")
                      ?.scrollIntoView({ behavior: "smooth" });
                  } else {
                    router.push("/#flash-sale");
                  }
                }}
                className="block w-full text-left px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 rounded-lg cursor-pointer"
              >
                {t("flashSale")}
              </button>
              <button
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  if (pathname === "/") {
                    document
                      .getElementById("trending")
                      ?.scrollIntoView({ behavior: "smooth" });
                  } else {
                    router.push("/#trending");
                  }
                }}
                className="block w-full text-left px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 rounded-lg cursor-pointer"
              >
                {t("topSales")}
              </button>
              <Link
                href="/about-us"
                onClick={() => setIsMobileMenuOpen(false)}
                className="block px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 rounded-lg"
              >
                {t("aboutUs")}
              </Link>
              <Link
                href="/contact-us"
                onClick={() => setIsMobileMenuOpen(false)}
                className="block px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 rounded-lg"
              >
                {t("contactUs")}
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Categories Modal Overlay */}
      {isCategoriesOpen && (
        <div
          className="fixed inset-0 bg-black/20 backdrop-blur-sm z-40"
          onClick={() => setIsCategoriesOpen(false)}
        />
      )}

      {/* Categories Modal Content */}
      {isCategoriesOpen && (
        <div
          className="fixed left-0 right-0 z-40
           flex justify-center px-4 lg:px-6"
          style={{ top: "96px" }}
        >
          <div
            className="bg-white rounded-2xl lg:rounded-3xl shadow-2xl overflow-hidden w-full max-w-6xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="flex flex-col lg:flex-row"
              style={{ height: "70vh", maxHeight: "600px" }}
            >
              {/* Left Sidebar - Categories */}
              <div className="w-full lg:w-64 bg-gray-50 border-b lg:border-b-0 lg:border-r border-gray-200 shrink-0 overflow-y-auto max-h-[30vh] lg:max-h-full">
                {categoriesLoading ? (
                  <div className="px-6 py-4 text-sm text-gray-500">
                    {t("loadingCategories")}
                  </div>
                ) : categories.length === 0 ? (
                  <div className="px-6 py-4 text-sm text-gray-500">
                    {t("noCategories")}
                  </div>
                ) : (
                  categories.map((category) => (
                    <Link
                      key={category.id}
                      href={`/products?category=${category.handle}`}
                      onClick={() => setIsCategoriesOpen(false)}
                      className="block w-full text-left px-6 py-4 text-sm lg:text-sm text-gray-700 hover:bg-white hover:text-gray-900 transition-colors border-b border-gray-200 last:border-b-0"
                    >
                      {category.name}
                    </Link>
                  ))
                )}
              </div>

              {/* Right Content - Seafood Showcase */}
              <div className="flex-1 p-6 lg:p-12 overflow-y-auto">
                <h2 className="text-xl lg:text-2xl font-semibold mb-6 lg:mb-8">
                  {t("discoverTrends")}
                </h2>
                <div className="grid grid-cols-2 lg:grid-cols-5 gap-6 lg:gap-8">
                  {seafoodTrends.map((item, index) => (
                    <div key={index} className="text-center">
                      <div className="bg-gray-50 rounded-xl lg:rounded-2xl mb-3 aspect-square flex items-center justify-center p-4">
                        <div className="relative w-full h-full">
                          <Image
                            src={item.image}
                            alt={item.name}
                            fill
                            className="object-contain"
                          />
                        </div>
                      </div>
                      <p className="text-sm lg:text-sm font-medium text-gray-700">
                        {item.name}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Logout Confirmation Dialog */}
      <Dialog open={showLogoutDialog} onOpenChange={setShowLogoutDialog}>
        <DialogContent className="sm:max-w-md p-0 overflow-hidden">
          <div className="flex flex-col items-center p-6 pt-8">
            {/* Illustration */}
            <div className="mb-6">
              <Image
                src="/illustration-logout.png"
                alt="Logout"
                width={180}
                height={180}
                className="mx-auto"
              />
            </div>

            {/* Title */}
            <DialogHeader className="text-center">
              <DialogTitle className="text-xl font-bold text-gray-900 mb-2">
                {t("logoutDialog.title")}
              </DialogTitle>
              <DialogDescription className="text-gray-500 text-sm">
                {t("logoutDialog.description")}
              </DialogDescription>
            </DialogHeader>

            {/* Buttons */}
            <div className="w-full mt-6 space-y-3">
              <button
                onClick={async () => {
                  setShowLogoutDialog(false);
                  await logout();
                  router.push("/");
                }}
                className="w-full py-3 text-white font-medium rounded-full transition-opacity hover:opacity-90"
                style={{
                  background: "linear-gradient(to right, #23429B, #C52129)",
                }}
              >
                {t("logoutDialog.confirm")}
              </button>
              <button
                onClick={() => setShowLogoutDialog(false)}
                className="w-full py-3 text-gray-700 font-medium hover:text-gray-900 transition-colors"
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
