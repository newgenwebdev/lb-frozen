import ProtectedNavbar from "@/components/layout/ProtectedNavbar";
import SiteFooter from "@/components/shared/SiteFooter";
import { SimilarItemsWrapper } from "@/components/shared/SimilarItemsWrapper";

export default function ProductLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-white">
      <ProtectedNavbar />
      {children}
      
      {/* Similar Items Section */}
      <div className="relative bg-lb-panel border-b border-lb-panel-line py-10 lg:py-14 overflow-hidden">
        <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-8 relative z-10">
          {/* Similar items carousel */}
          <SimilarItemsWrapper />
        </div>
      </div>

      <SiteFooter />
    </div>
  );
}
