import ProtectedNavbar from "@/components/layout/ProtectedNavbar";
import SiteFooter from "@/components/shared/SiteFooter";

export default function CardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-white">
        <ProtectedNavbar />
        {children}
        <SiteFooter />
    </div>
  );
}