import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ClientPortalSlidesAdminPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/client/ClientPortalSlidesAdminPage")));

function RouteComponent() {
  return (
    <ClientPortalSlidesAdminPage />
  );
}

export const Route = createFileRoute("/client/admin/slides/")({
  component: RouteComponent,
});
