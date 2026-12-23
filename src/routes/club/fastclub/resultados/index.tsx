import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ResultadosPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/fastclub/ResultadosPage")));

function RouteComponent() {
  return (
    <ResultadosPage />
  );
}

export const Route = createFileRoute("/club/fastclub/resultados/")({
  component: RouteComponent,
});
