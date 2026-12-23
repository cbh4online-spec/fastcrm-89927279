import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const IndicadoresPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/fastclub/rede-privada/IndicadoresPage")));

function RouteComponent() {
  return (
    <IndicadoresPage />
  );
}

export const Route = createFileRoute("/club/fastclub/rede-privada/indicadores/")({
  component: RouteComponent,
});
