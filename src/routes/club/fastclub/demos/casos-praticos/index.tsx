import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const CasosPraticosPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/fastclub/demos/CasosPraticosPage")));

function RouteComponent() {
  return (
    <CasosPraticosPage />
  );
}

export const Route = createFileRoute("/club/fastclub/demos/casos-praticos/")({
  component: RouteComponent,
});
