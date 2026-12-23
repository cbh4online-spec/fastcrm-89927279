import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const EficienciaParePage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/fastclub/metodo-pare/EficienciaPage")));

function RouteComponent() {
  return (
    <EficienciaParePage />
  );
}

export const Route = createFileRoute("/club/fastclub/metodo-pare/eficiencia/")({
  component: RouteComponent,
});
