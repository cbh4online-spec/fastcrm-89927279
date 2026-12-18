import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const AtualizacoesPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/fastclub/AtualizacoesPage")));

function RouteComponent() {
  return (
    <AtualizacoesPage />
  );
}

export const Route = createFileRoute("/club/fastclub/atualizacoes/")({
  component: RouteComponent,
});
