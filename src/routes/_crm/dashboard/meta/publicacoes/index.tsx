import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const MetaPublicationsPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/meta/MetaPublicationsPage")));

function RouteComponent() {
  return (
    <MetaPublicationsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/meta/publicacoes/")({
  component: RouteComponent,
});
