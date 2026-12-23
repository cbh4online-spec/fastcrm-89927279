import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const AutomacaoParePage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/fastclub/metodo-pare/AutomacaoPage")));

function RouteComponent() {
  return (
    <AutomacaoParePage />
  );
}

export const Route = createFileRoute("/club/fastclub/metodo-pare/automacao/")({
  component: RouteComponent,
});
