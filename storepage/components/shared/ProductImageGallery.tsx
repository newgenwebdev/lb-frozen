"use client";

import { useState, useRef, useEffect } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import {
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  X,
  Heart,
  Share2,
} from "lucide-react";

interface ProductImage {
  id: string;
  url: string;
}

interface ProductImageGalleryProps {
  images: ProductImage[];
  thumbnail?: string;
  productTitle: string;
  discount?: number;
  isInWishlist?: boolean;
  onWishlistClick?: () => void;
  onShareClick?: () => void;
}

export function ProductImageGallery({
  images,
  thumbnail,
  productTitle,
  discount = 0,
  isInWishlist = false,
  onWishlistClick,
  onShareClick,
}: ProductImageGalleryProps) {
  const t = useTranslations("Gallery");
  // Build gallery images list - use images array, fallback to thumbnail
  const galleryImages =
    images.length > 0
      ? images.map((img) => img.url)
      : thumbnail
      ? [thumbnail]
      : ["/placeholder-product.svg"];

  const [activeIndex, setActiveIndex] = useState(0);
  const [isZoomed, setIsZoomed] = useState(false);

  const goToPrevious = () => {
    setActiveIndex((prev) =>
      prev === 0 ? galleryImages.length - 1 : prev - 1
    );
  };

  const goToNext = () => {
    setActiveIndex((prev) =>
      prev === galleryImages.length - 1 ? 0 : prev + 1
    );
  };

  // Handle keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isZoomed) {
        if (e.key === "Escape") setIsZoomed(false);
        if (e.key === "ArrowLeft") goToPrevious();
        if (e.key === "ArrowRight") goToNext();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isZoomed]);

  // Touch/swipe handling for mobile
  const touchStartX = useRef<number | null>(null);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;

    const touchEndX = e.changedTouches[0].clientX;
    const diff = touchStartX.current - touchEndX;

    if (Math.abs(diff) > 50) {
      if (diff > 0) {
        goToNext();
      } else {
        goToPrevious();
      }
    }

    touchStartX.current = null;
  };

  return (
    <>
      <div className="space-y-3">
        {/* Main Image */}
        <div
          className="relative rounded-xs lg:rounded-xs aspect-square overflow-hidden group"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          {/* Discount Badge */}
          {discount > 0 && (
            <span className="absolute top-2 left-2 lg:top-4 lg:left-4 bg-lb-red text-white text-xs font-medium px-2 py-1 rounded z-10">
              {t("percentOff", { percent: discount })}
            </span>
          )}

          {/* Top Right Action Buttons */}
          <div className="absolute top-2 right-2 lg:top-4 lg:right-4 flex gap-2 z-10">
            {/* Share Button */}
            <button
              onClick={onShareClick}
              className="w-8 h-8 lg:w-10 lg:h-10 bg-white rounded-full flex items-center justify-center hover:bg-lb-paper shadow-sm"
              aria-label={t("shareProduct")}
            >
              <Share2 className="w-4 h-4 lg:w-5 lg:h-5 text-lb-muted" />
            </button>
            {/* Wishlist Button */}
            <button
              onClick={onWishlistClick}
              className="w-8 h-8 lg:w-10 lg:h-10 bg-white rounded-full flex items-center justify-center hover:bg-lb-paper shadow-sm"
              aria-label={
                isInWishlist ? t("removeFromWishlist") : t("addToWishlist")
              }
            >
              <Heart
                className={`w-4 h-4 lg:w-5 lg:h-5 ${
                  isInWishlist ? "fill-red-500 text-red-500" : "text-lb-steel"
                }`}
              />
            </button>
          </div>

          {/* Navigation Arrows - Only show if multiple images */}
          {galleryImages.length > 1 && (
            <>
              <button
                onClick={goToPrevious}
                className="absolute left-2 lg:left-4 top-1/2 -translate-y-1/2 w-8 h-8 lg:w-10 lg:h-10 bg-white/90 hover:bg-white rounded-full flex items-center justify-center shadow-md opacity-0 group-hover:opacity-100 transition-opacity z-10"
                aria-label={t("previousImage")}
              >
                <ChevronLeft className="w-5 h-5 text-lb-muted" />
              </button>
              <button
                onClick={goToNext}
                className="absolute right-2 lg:right-4 top-1/2 -translate-y-1/2 w-8 h-8 lg:w-10 lg:h-10 bg-white/90 hover:bg-white rounded-full flex items-center justify-center shadow-md opacity-0 group-hover:opacity-100 transition-opacity z-10"
                aria-label={t("nextImage")}
              >
                <ChevronRight className="w-5 h-5 text-lb-muted" />
              </button>
            </>
          )}

          {/* Zoom Button */}
          <button
            onClick={() => setIsZoomed(true)}
            className="absolute bottom-2 right-2 lg:bottom-4 lg:right-4 w-8 h-8 lg:w-10 lg:h-10 bg-white rounded-full flex items-center justify-center hover:bg-lb-paper shadow-sm z-10"
            aria-label={t("zoomImage")}
          >
            <ZoomIn className="w-4 h-4 lg:w-5 lg:h-5 text-lb-muted" />
          </button>

          {/* Main Image */}
          <Image
            src={galleryImages[activeIndex]}
            alt={t("imageAlt", { title: productTitle, index: activeIndex + 1 })}
            width={800}
            height={800}
            className="w-full h-full object-cover cursor-pointer transition-transform duration-200"
            onClick={() => setIsZoomed(true)}
            priority={activeIndex === 0}
          />

          {/* Dot Navigation - Only show if multiple images */}
          {galleryImages.length > 1 && (
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5 z-10">
              {galleryImages.map((_, index) => (
                <button
                  key={index}
                  onClick={() => setActiveIndex(index)}
                  className={`w-2 h-2 rounded-full transition-all ${
                    index === activeIndex
                      ? "bg-lb-panel w-4"
                      : "bg-gray-400 hover:bg-gray-600"
                  }`}
                  aria-label={t("goToImage", { index: index + 1 })}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Lightbox/Zoom Modal */}
      {isZoomed && (
        <div
          className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center"
          onClick={() => setIsZoomed(false)}
        >
          {/* Close Button */}
          <button
            onClick={() => setIsZoomed(false)}
            className="absolute top-4 right-4 w-10 h-10 bg-white/10 hover:bg-white/20 rounded-full flex items-center justify-center transition-colors z-10"
            aria-label={t("close")}
          >
            <X className="w-6 h-6 text-white" />
          </button>

          {/* Navigation Arrows */}
          {galleryImages.length > 1 && (
            <>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  goToPrevious();
                }}
                className="absolute left-4 top-1/2 -translate-y-1/2 w-12 h-12 bg-white/10 hover:bg-white/20 rounded-full flex items-center justify-center transition-colors z-10"
                aria-label={t("previousImage")}
              >
                <ChevronLeft className="w-6 h-6 text-white" />
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  goToNext();
                }}
                className="absolute right-4 top-1/2 -translate-y-1/2 w-12 h-12 bg-white/10 hover:bg-white/20 rounded-full flex items-center justify-center transition-colors z-10"
                aria-label={t("nextImage")}
              >
                <ChevronRight className="w-6 h-6 text-white" />
              </button>
            </>
          )}

          {/* Zoomed Image */}
          <div
            className="relative w-full h-full max-w-4xl max-h-[80vh] p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <Image
              src={galleryImages[activeIndex]}
              alt={t("imageAlt", { title: productTitle, index: activeIndex + 1 })}
              fill
              className="object-contain"
            />
          </div>

          {/* Dot Navigation at Bottom */}
          {galleryImages.length > 1 && (
            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-2 z-10">
              {galleryImages.map((_, index) => (
                <button
                  key={index}
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveIndex(index);
                  }}
                  className={`w-2.5 h-2.5 rounded-full transition-all ${
                    index === activeIndex
                      ? "bg-white w-5"
                      : "bg-white/40 hover:bg-white/70"
                  }`}
                  aria-label={t("goToImage", { index: index + 1 })}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </>
  );
}

export default ProductImageGallery;
