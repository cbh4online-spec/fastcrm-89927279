import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const DemonstracoesPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/fastclub/demos/DemonstracoesPage")));

function RouteComponent() {
  return (
    <DemonstracoesPage />
  );
}

export const Route = createFileRoute("/club/fastclub/demos/demonstracoes/")({
  component: RouteComponent,
});
