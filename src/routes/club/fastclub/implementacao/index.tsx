import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ImplementacaoPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/fastclub/ImplementacaoPage")));

function RouteComponent() {
  return (
    <ImplementacaoPage />
  );
}

export const Route = createFileRoute("/club/fastclub/implementacao/")({
  component: RouteComponent,
});
