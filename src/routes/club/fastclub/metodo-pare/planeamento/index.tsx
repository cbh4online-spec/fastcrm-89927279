import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const PlaneamentoParePage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/fastclub/metodo-pare/PlaneamentoPage")));

function RouteComponent() {
  return (
    <PlaneamentoParePage />
  );
}

export const Route = createFileRoute("/club/fastclub/metodo-pare/planeamento/")({
  component: RouteComponent,
});
