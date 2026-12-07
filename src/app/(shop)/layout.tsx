import { ShopPageGuide } from "@/components/layout/shop-page-guide";
import { BottomNav, Footer, Header } from "@/components/layout/site-chrome";

export default function ShopLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header />
      <main id="main" className="mx-auto min-h-[60vh] max-w-7xl px-4 pb-24 pt-4 md:pb-8 md:pt-6">
        <ShopPageGuide />
        {children}
      </main>
      <Footer />
      <BottomNav />
    </>
  );
}
