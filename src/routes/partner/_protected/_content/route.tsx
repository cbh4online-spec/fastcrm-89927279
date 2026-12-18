import { createFileRoute } from "@tanstack/react-router";
import { Suspense } from "react";
import { PartnerLoadingScreen } from "@/components/partner/PartnerLoadingScreen";
import { Outlet } from "@/lib/router-compat";

/**
 * Wrapper de Suspense apenas para o conteúdo das rotas autenticadas.
 *
 * Fica DENTRO do `PartnerProtectedLayout`, abaixo do header/nav, para que
 * o lazy-load de uma nova página só substitua o conteúdo principal —
 * o chrome do portal (header, branding, cart badge) permanece montado.
 */
function PartnerSuspenseOutlet() {
  return (
    <Suspense fallback={<PartnerLoadingScreen message="A carregar…" inline />}>
      <Outlet />
    </Suspense>
  );
}

function RouteComponent() {
  return (
    <PartnerSuspenseOutlet />
  );
}

export const Route = createFileRoute("/partner/_protected/_content")({
  component: RouteComponent,
});
