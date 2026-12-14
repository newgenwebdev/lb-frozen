import Image from "next/image";

interface PhotoFrameProps {
  src?: string | null;
  alt: string;
  placeholder: string;
  className?: string;
}

// Square photo frame. Without an image it shows a dashed "产品图片 / Photo" placeholder.
export default function PhotoFrame({ src, alt, placeholder, className = "" }: PhotoFrameProps) {
  if (src) {
    return (
      <div className={`relative overflow-hidden rounded-[3px] border border-lb-line bg-white ${className}`}>
        {/* Optimised by next/image: the admin uploads full-size photos, this serves a small WebP */}
        <Image src={src} alt={alt} fill sizes="112px" className="object-cover" />
      </div>
    );
  }

  return (
    <div
      className={`grid place-items-center rounded-[3px] border border-dashed border-lb-steel bg-white px-1 text-center text-[11px] leading-normal text-lb-steel md:text-xs ${className}`}
    >
      <span className="whitespace-pre-line">{placeholder}</span>
    </div>
  );
}
