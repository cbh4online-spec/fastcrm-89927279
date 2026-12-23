import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const GestoresPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/dashboard/GestoresPage")));

function RouteComponent() {
  return (
    <GestoresPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/gestores/")({
  component: RouteComponent,
});
