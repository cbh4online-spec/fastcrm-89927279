import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ResultadosParePage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/fastclub/metodo-pare/ResultadosParePage")));

function RouteComponent() {
  return (
    <ResultadosParePage />
  );
}

export const Route = createFileRoute("/club/fastclub/metodo-pare/resultados/")({
  component: RouteComponent,
});
