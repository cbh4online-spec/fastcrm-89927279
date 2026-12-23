import { createFileRoute } from "@tanstack/react-router";
import { EmptyPage } from "@/lib/ssr-page-stub";
import { StoreErrorBoundary } from "@/components/store/StoreErrorBoundary";
import StoreProductPagePage from "@/pages/store/StoreProductPage";

// Importada diretamente (e não com lazy) para o HTML já pedir o código da página ao browser.
// No servidor fica a página vazia, para o código dela não entrar nessa parte.
const StoreProductPage = import.meta.env.SSR ? EmptyPage : StoreProductPagePage;

function RouteComponent() {
  return (
    <StoreErrorBoundary><StoreProductPage /></StoreErrorBoundary>
  );
}

export const Route = createFileRoute("/store/$workspaceSlug/product/$productId/")({
  component: RouteComponent,
});
