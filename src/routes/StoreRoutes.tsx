import { lazy } from "react";
import { Route, Routes } from "react-router-dom";
import { StoreCartProvider } from "@/contexts/StoreCartContext";
import { StoreErrorBoundary } from "@/components/store/StoreErrorBoundary";
import { StoreThemeLayout } from "@/components/store/theme/StoreThemeScope";

const StorePage = lazy(() => import("@/pages/store/StorePage"));
const StoreProductPage = lazy(() => import("@/pages/store/StoreProductPage"));
const StoreCheckoutPage = lazy(() => import("@/pages/store/StoreCheckoutPage"));
const StoreSuccessPage = lazy(() => import("@/pages/store/StoreSuccessPage"));
const StoreCancelPage = lazy(() => import("@/pages/store/StoreCancelPage"));
const StoreWishlistPage = lazy(() => import("@/pages/store/StoreWishlistPage"));
const StoreOrderHistoryPage = lazy(() => import("@/pages/store/StoreOrderHistoryPage"));
const StoreDigitalAssetsPage = lazy(() => import("@/pages/store/StoreDigitalAssetsPage"));
const StoreLoyaltyPage = lazy(() => import("@/pages/store/StoreLoyaltyPage"));
const StoreReferralPage = lazy(() => import("@/pages/store/StoreReferralPage"));
const StoreGiftCardsPage = lazy(() => import("@/pages/store/StoreGiftCardsPage"));
const StoreRecoverCartPage = lazy(() => import("@/pages/store/StoreRecoverCartPage"));
const StoreSellerPage = lazy(() => import("@/pages/store/StoreSellerPage"));
const StoreOrderTrackingPage = lazy(() => import("@/pages/store/StoreOrderTrackingPage"));
const StoreTermsPage = lazy(() => import("@/pages/store/StoreTermsPage"));
const StoreCatalogViewPage = lazy(() => import("@/pages/store/StoreCatalogViewPage"));
const StoreBusinessPage = lazy(() => import("@/pages/store/StoreBusinessPage"));

export function StoreRoutes() {
  return (
    <StoreCartProvider>
      <Routes>
        {/* Tema claro/escuro por loja, independente do CRM, em todas as páginas da loja. */}
        <Route path=":workspaceSlug" element={<StoreThemeLayout />}>
          <Route index element={<StorePage />} />
          <Route
            path="product/:productId"
            element={<StoreErrorBoundary><StoreProductPage /></StoreErrorBoundary>}
          />
          <Route path="checkout" element={<StoreCheckoutPage />} />
          <Route path="success" element={<StoreSuccessPage />} />
          <Route path="cancel" element={<StoreCancelPage />} />
          <Route path="wishlist" element={<StoreWishlistPage />} />
          <Route path="orders" element={<StoreOrderHistoryPage />} />
          <Route path="downloads" element={<StoreDigitalAssetsPage />} />
          <Route path="loyalty" element={<StoreLoyaltyPage />} />
          <Route path="referrals" element={<StoreReferralPage />} />
          <Route path="gift-cards" element={<StoreGiftCardsPage />} />
          <Route path="recover/:token" element={<StoreRecoverCartPage />} />
          <Route path="seller/:sellerSlug" element={<StoreSellerPage />} />
          <Route path="order/:orderId" element={<StoreOrderTrackingPage />} />
          <Route path="terms" element={<StoreTermsPage />} />
          <Route path="empresas" element={<StoreBusinessPage />} />
          <Route path="catalog/:catalogSlug" element={<StoreCatalogViewPage />} />
        </Route>
      </Routes>
    </StoreCartProvider>
  );
}
