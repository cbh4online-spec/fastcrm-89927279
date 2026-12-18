import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const EstrategiasPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/fastclub/rede-privada/EstrategiasPage")));

function RouteComponent() {
  return (
    <EstrategiasPage />
  );
}

export const Route = createFileRoute("/club/fastclub/rede-privada/estrategias/")({
  component: RouteComponent,
});
