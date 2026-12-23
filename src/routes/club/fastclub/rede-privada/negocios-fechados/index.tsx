import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const NegociosFechadosPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/fastclub/rede-privada/NegociosFechadosPage")));

function RouteComponent() {
  return (
    <NegociosFechadosPage />
  );
}

export const Route = createFileRoute("/club/fastclub/rede-privada/negocios-fechados/")({
  component: RouteComponent,
});
