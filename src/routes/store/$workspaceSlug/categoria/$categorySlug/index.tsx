import { createFileRoute } from "@tanstack/react-router";
import { EmptyPage } from "@/lib/ssr-page-stub";
import StorePagePage from "@/pages/store/StorePage";

// Importada diretamente (e não com lazy) para o HTML já pedir o código da página ao browser.
// No servidor fica a página vazia, para o código dela não entrar nessa parte.
const StorePage = import.meta.env.SSR ? EmptyPage : StorePagePage;

function RouteComponent() {
  return <StorePage />;
}

export const Route = createFileRoute(
  "/store/$workspaceSlug/categoria/$categorySlug/",
)({
  component: RouteComponent,
});
